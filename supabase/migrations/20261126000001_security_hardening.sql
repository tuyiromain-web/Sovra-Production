-- ==============================================================================
-- SOVRA PRODUCTION SCHEMA - MIGRATION 004 (M4 SECURITY HARDENING)
-- Remediates:
--   1. Self-service Admin privilege escalation in handle_new_user() & profiles
--   2. Cross-tenant RLS isolation gaps across all multi-tenant tables
--   3. Storage bucket SVG XSS & cross-tenant storage.objects policies
--   4. Adds secure SECURITY DEFINER RPC register_school_workspace()
-- ==============================================================================

-- ==============================================================================
-- 1. PRIVILEGE ESCALATION REMEDIATION (AUTH & PROFILES)
-- ==============================================================================

-- 1a. Recreate handle_new_user() — never accept 'Admin' from raw_user_meta_data,
-- validate school_id UUID against public.schools, and never overwrite role/school_id on conflict.
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_school_id UUID;
  v_meta_school_id TEXT;
  v_role public.user_role := 'Student';
  v_role_text TEXT;
BEGIN
  -- Safely validate optional school_id from user metadata
  v_meta_school_id := NULLIF(trim(NEW.raw_user_meta_data->>'school_id'), '');
  IF v_meta_school_id IS NOT NULL
     AND v_meta_school_id ~ '^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$' THEN
    SELECT id INTO v_school_id
    FROM public.schools
    WHERE id = v_meta_school_id::uuid
    LIMIT 1;
  END IF;

  -- Fallback to default INES-Ruhengeri workspace or earliest school
  IF v_school_id IS NULL THEN
    SELECT id INTO v_school_id FROM public.schools WHERE slug = 'ines-ruhengeri' LIMIT 1;
  END IF;
  IF v_school_id IS NULL THEN
    SELECT id INTO v_school_id FROM public.schools ORDER BY created_at ASC LIMIT 1;
  END IF;

  -- Only allow non-Admin roles during self-signup; default to 'Student'
  v_role_text := NEW.raw_user_meta_data->>'role';
  IF v_role_text IN ('Student', 'Class Representative', 'Lecturer') THEN
    v_role := v_role_text::public.user_role;
  ELSE
    v_role := 'Student';
  END IF;

  INSERT INTO public.profiles (
    id,
    school_id,
    name,
    email,
    student_id,
    role,
    academic_year,
    avatar_url
  ) VALUES (
    NEW.id,
    v_school_id,
    COALESCE(NULLIF(trim(NEW.raw_user_meta_data->>'name'), ''), split_part(NEW.email, '@', 1)),
    NEW.email,
    COALESCE(NULLIF(trim(NEW.raw_user_meta_data->>'studentId'), ''), 'STD-' || substr(md5(random()::text), 1, 6)),
    v_role,
    COALESCE(NULLIF(trim(NEW.raw_user_meta_data->>'academicYear'), ''), 'Year 1'),
    NEW.raw_user_meta_data->>'avatarUrl'
  )
  ON CONFLICT (id) DO UPDATE SET
    name = EXCLUDED.name,
    email = EXCLUDED.email,
    academic_year = EXCLUDED.academic_year;

  RETURN NEW;
END;
$$;

-- 1b. BEFORE UPDATE trigger on public.profiles to prevent unauthorized role or school_id changes
CREATE OR REPLACE FUNCTION public.protect_profile_role_and_school_fn()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_caller_role public.user_role;
  v_caller_school_id UUID;
BEGIN
  IF NEW.role IS DISTINCT FROM OLD.role OR NEW.school_id IS DISTINCT FROM OLD.school_id THEN
    -- Allow trusted system RPCs (app.bypass_profile_guard = 'on') or privileged DB sessions (auth.uid() IS NULL)
    IF current_setting('app.bypass_profile_guard', true) = 'on' OR auth.uid() IS NULL THEN
      RETURN NEW;
    END IF;

    SELECT role, school_id
    INTO v_caller_role, v_caller_school_id
    FROM public.profiles
    WHERE id = auth.uid();

    -- Only a same-school Admin may change role, and school_id cannot be reassigned across tenants
    IF v_caller_role IS DISTINCT FROM 'Admin'
       OR v_caller_school_id IS DISTINCT FROM OLD.school_id
       OR NEW.school_id IS DISTINCT FROM OLD.school_id THEN
      RAISE EXCEPTION 'Unauthorized: role and school_id cannot be modified directly'
        USING ERRCODE = '42501';
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS protect_profile_role_and_school ON public.profiles;
CREATE TRIGGER protect_profile_role_and_school
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.protect_profile_role_and_school_fn();

-- 1c. Secure SECURITY DEFINER RPC for registering a new school workspace and promoting caller to Admin
CREATE OR REPLACE FUNCTION public.register_school_workspace(
  p_name TEXT,
  p_code TEXT,
  p_domain TEXT DEFAULT NULL,
  p_country TEXT DEFAULT 'Rwanda'
)
RETURNS public.schools
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_uid UUID;
  v_clean_name TEXT;
  v_clean_code TEXT;
  v_base_slug TEXT;
  v_slug TEXT;
  v_school public.schools;
BEGIN
  v_uid := auth.uid();
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required to register a school workspace'
      USING ERRCODE = '42501';
  END IF;

  v_clean_name := trim(COALESCE(p_name, ''));
  v_clean_code := upper(trim(COALESCE(p_code, '')));

  IF length(v_clean_name) < 2 THEN
    RAISE EXCEPTION 'School name must be at least 2 characters'
      USING ERRCODE = '22023';
  END IF;
  IF length(v_clean_code) < 2 THEN
    RAISE EXCEPTION 'School code must be at least 2 characters'
      USING ERRCODE = '22023';
  END IF;

  v_base_slug := trim(both '-' from regexp_replace(lower(v_clean_name), '[^a-z0-9]+', '-', 'g'));
  IF v_base_slug = '' THEN
    v_base_slug := 'school-' || substr(md5(random()::text), 1, 6);
  END IF;

  v_slug := v_base_slug;
  IF EXISTS (SELECT 1 FROM public.schools WHERE slug = v_slug) THEN
    v_slug := v_base_slug || '-' || substr(md5(random()::text), 1, 4);
  END IF;

  INSERT INTO public.schools (name, slug, code, domain, country)
  VALUES (
    v_clean_name,
    v_slug,
    v_clean_code,
    NULLIF(trim(COALESCE(p_domain, '')), ''),
    COALESCE(NULLIF(trim(COALESCE(p_country, '')), ''), 'Rwanda')
  )
  RETURNING * INTO v_school;

  -- Bypass profile guard within this block only to assign caller as Admin of the new school
  BEGIN
    PERFORM set_config('app.bypass_profile_guard', 'on', true);

    UPDATE public.profiles
    SET school_id = v_school.id,
        role = 'Admin'
    WHERE id = v_uid;

    PERFORM set_config('app.bypass_profile_guard', 'off', true);
  EXCEPTION WHEN OTHERS THEN
    PERFORM set_config('app.bypass_profile_guard', 'off', true);
    RAISE;
  END;

  RETURN v_school;
END;
$$;

REVOKE ALL ON FUNCTION public.register_school_workspace(TEXT, TEXT, TEXT, TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.register_school_workspace(TEXT, TEXT, TEXT, TEXT) TO authenticated;

-- ==============================================================================
-- 2. CROSS-TENANT RLS HARDENING
-- ==============================================================================

-- 2a. SCHOOLS
DROP POLICY IF EXISTS "Schools manageable by Admin only" ON public.schools;
CREATE POLICY "Schools updatable by own school Admin only"
  ON public.schools FOR UPDATE
  TO authenticated
  USING (
    public.get_current_user_role() = 'Admin'
    AND id = public.get_current_user_school_id()
  )
  WITH CHECK (
    public.get_current_user_role() = 'Admin'
    AND id = public.get_current_user_school_id()
  );

CREATE POLICY "Schools deletable by own school Admin only"
  ON public.schools FOR DELETE
  TO authenticated
  USING (
    public.get_current_user_role() = 'Admin'
    AND id = public.get_current_user_school_id()
  );

-- 2b. PROFILES
DROP POLICY IF EXISTS "Profiles viewable by authenticated users in same school or admins" ON public.profiles;
CREATE POLICY "Profiles viewable by authenticated users in same school"
  ON public.profiles FOR SELECT
  TO authenticated
  USING (
    school_id = public.get_current_user_school_id()
    OR id = (SELECT auth.uid())
  );

DROP POLICY IF EXISTS "Users can update own profile" ON public.profiles;
CREATE POLICY "Users can update own profile"
  ON public.profiles FOR UPDATE
  TO authenticated
  USING (id = (SELECT auth.uid()))
  WITH CHECK (
    id = (SELECT auth.uid())
    AND role = public.get_current_user_role()
    AND school_id IS NOT DISTINCT FROM public.get_current_user_school_id()
  );

DROP POLICY IF EXISTS "Admins can update all profiles" ON public.profiles;
CREATE POLICY "Admins can update all profiles"
  ON public.profiles FOR UPDATE
  TO authenticated
  USING (
    public.get_current_user_role() = 'Admin'
    AND school_id = public.get_current_user_school_id()
  )
  WITH CHECK (
    public.get_current_user_role() = 'Admin'
    AND school_id = public.get_current_user_school_id()
  );

-- 2c. COURSES
DROP POLICY IF EXISTS "Courses viewable by same school" ON public.courses;
CREATE POLICY "Courses viewable by same school"
  ON public.courses FOR SELECT
  TO authenticated
  USING (school_id = public.get_current_user_school_id());

-- 2d. RESOURCES
DROP POLICY IF EXISTS "Resources viewable by authenticated users in same school" ON public.resources;
CREATE POLICY "Resources viewable by authenticated users in same school"
  ON public.resources FOR SELECT
  TO authenticated
  USING (
    school_id = public.get_current_user_school_id()
    AND (
      approved = true
      OR uploaded_by_id = (SELECT auth.uid())
      OR public.get_current_user_role() IN ('Lecturer', 'Admin')
    )
  );

DROP POLICY IF EXISTS "Resource owners, Lecturers, and Admins can update resources" ON public.resources;
CREATE POLICY "Resource owners, Lecturers, and Admins can update resources"
  ON public.resources FOR UPDATE
  TO authenticated
  USING (
    school_id = public.get_current_user_school_id()
    AND (
      uploaded_by_id = (SELECT auth.uid())
      OR public.get_current_user_role() IN ('Lecturer', 'Admin')
    )
  )
  WITH CHECK (
    school_id = public.get_current_user_school_id()
    AND (
      uploaded_by_id = (SELECT auth.uid())
      OR public.get_current_user_role() IN ('Lecturer', 'Admin')
    )
  );

DROP POLICY IF EXISTS "Resource owners and Admins can delete resources" ON public.resources;
CREATE POLICY "Resource owners and Admins can delete resources"
  ON public.resources FOR DELETE
  TO authenticated
  USING (
    school_id = public.get_current_user_school_id()
    AND (
      uploaded_by_id = (SELECT auth.uid())
      OR public.get_current_user_role() = 'Admin'
    )
  );

-- 2e. ASSIGNMENTS
DROP POLICY IF EXISTS "Assignments viewable by students and staff in same school" ON public.assignments;
CREATE POLICY "Assignments viewable by students and staff in same school"
  ON public.assignments FOR SELECT
  TO authenticated
  USING (school_id = public.get_current_user_school_id());

DROP POLICY IF EXISTS "Lecturers and Admins can update assignments" ON public.assignments;
CREATE POLICY "Lecturers and Admins can update assignments"
  ON public.assignments FOR UPDATE
  TO authenticated
  USING (
    school_id = public.get_current_user_school_id()
    AND public.get_current_user_role() IN ('Lecturer', 'Admin')
  )
  WITH CHECK (
    school_id = public.get_current_user_school_id()
    AND public.get_current_user_role() IN ('Lecturer', 'Admin')
  );

-- 2f. ASSIGNMENT SUBMISSIONS (Scoped via parent assignment's school_id)
DROP POLICY IF EXISTS "Students see own submissions, Lecturers/Admins see all for their school" ON public.assignment_submissions;
CREATE POLICY "Students see own submissions, Lecturers/Admins see all for their school"
  ON public.assignment_submissions FOR SELECT
  TO authenticated
  USING (
    student_id = (SELECT auth.uid())
    OR (
      public.get_current_user_role() IN ('Lecturer', 'Admin')
      AND EXISTS (
        SELECT 1 FROM public.assignments a
        WHERE a.id = assignment_id
          AND a.school_id = public.get_current_user_school_id()
      )
    )
  );

DROP POLICY IF EXISTS "Students can insert own submission" ON public.assignment_submissions;
CREATE POLICY "Students can insert own submission"
  ON public.assignment_submissions FOR INSERT
  TO authenticated
  WITH CHECK (
    student_id = (SELECT auth.uid())
    AND EXISTS (
      SELECT 1 FROM public.assignments a
      WHERE a.id = assignment_id
        AND a.school_id = public.get_current_user_school_id()
    )
  );

DROP POLICY IF EXISTS "Students can update own submission before grading, staff can grade" ON public.assignment_submissions;
CREATE POLICY "Students can update own submission before grading, staff can grade"
  ON public.assignment_submissions FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.assignments a
      WHERE a.id = assignment_id
        AND a.school_id = public.get_current_user_school_id()
    )
    AND (
      (student_id = (SELECT auth.uid()) AND grade IS NULL)
      OR public.get_current_user_role() IN ('Lecturer', 'Admin')
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.assignments a
      WHERE a.id = assignment_id
        AND a.school_id = public.get_current_user_school_id()
    )
    AND (
      (student_id = (SELECT auth.uid()) AND grade IS NULL)
      OR public.get_current_user_role() IN ('Lecturer', 'Admin')
    )
  );

-- 2g. FORUM POSTS & REPLIES
DROP POLICY IF EXISTS "Forum posts viewable by same school" ON public.forum_posts;
CREATE POLICY "Forum posts viewable by same school"
  ON public.forum_posts FOR SELECT
  TO authenticated
  USING (school_id = public.get_current_user_school_id());

DROP POLICY IF EXISTS "Post authors and Admins can update/delete posts" ON public.forum_posts;
CREATE POLICY "Post authors and Admins can update/delete posts"
  ON public.forum_posts FOR ALL
  TO authenticated
  USING (
    school_id = public.get_current_user_school_id()
    AND (
      author_id = (SELECT auth.uid())
      OR public.get_current_user_role() = 'Admin'
    )
  )
  WITH CHECK (
    school_id = public.get_current_user_school_id()
    AND (
      author_id = (SELECT auth.uid())
      OR public.get_current_user_role() = 'Admin'
    )
  );

DROP POLICY IF EXISTS "Forum replies viewable by all in same school" ON public.forum_replies;
CREATE POLICY "Forum replies viewable by all in same school"
  ON public.forum_replies FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.forum_posts p
      WHERE p.id = post_id
        AND p.school_id = public.get_current_user_school_id()
    )
  );

DROP POLICY IF EXISTS "Users can reply to posts" ON public.forum_replies;
CREATE POLICY "Users can reply to posts"
  ON public.forum_replies FOR INSERT
  TO authenticated
  WITH CHECK (
    author_id = (SELECT auth.uid())
    AND EXISTS (
      SELECT 1 FROM public.forum_posts p
      WHERE p.id = post_id
        AND p.school_id = public.get_current_user_school_id()
    )
  );

-- 2h. ATTENDANCE SESSIONS & LOGS
DROP POLICY IF EXISTS "Attendance sessions viewable by same school" ON public.attendance_sessions;
CREATE POLICY "Attendance sessions viewable by same school"
  ON public.attendance_sessions FOR SELECT
  TO authenticated
  USING (school_id = public.get_current_user_school_id());

DROP POLICY IF EXISTS "Session creators, Lecturers, and Admins can update sessions" ON public.attendance_sessions;
CREATE POLICY "Session creators, Lecturers, and Admins can update sessions"
  ON public.attendance_sessions FOR UPDATE
  TO authenticated
  USING (
    school_id = public.get_current_user_school_id()
    AND (
      created_by = (SELECT auth.uid())
      OR public.get_current_user_role() IN ('Lecturer', 'Admin')
    )
  )
  WITH CHECK (
    school_id = public.get_current_user_school_id()
    AND (
      created_by = (SELECT auth.uid())
      OR public.get_current_user_role() IN ('Lecturer', 'Admin')
    )
  );

DROP POLICY IF EXISTS "Students see own attendance logs, Staff see all logs" ON public.attendance_logs;
CREATE POLICY "Students see own attendance logs, Staff see all logs"
  ON public.attendance_logs FOR SELECT
  TO authenticated
  USING (
    student_id = (SELECT auth.uid())
    OR (
      public.get_current_user_role() IN ('Class Representative', 'Lecturer', 'Admin')
      AND EXISTS (
        SELECT 1 FROM public.attendance_sessions s
        WHERE s.id = session_id
          AND s.school_id = public.get_current_user_school_id()
      )
    )
  );

DROP POLICY IF EXISTS "Students can log their own attendance" ON public.attendance_logs;
CREATE POLICY "Students can log their own attendance"
  ON public.attendance_logs FOR INSERT
  TO authenticated
  WITH CHECK (
    student_id = (SELECT auth.uid())
    AND EXISTS (
      SELECT 1 FROM public.attendance_sessions s
      WHERE s.id = session_id
        AND s.school_id = public.get_current_user_school_id()
        AND s.is_active = true
    )
  );

-- 2i. NOTIFICATIONS
DROP POLICY IF EXISTS "Users see personal notifications and school-wide broadcasts" ON public.notifications;
CREATE POLICY "Users see personal notifications and school-wide broadcasts"
  ON public.notifications FOR SELECT
  TO authenticated
  USING (
    school_id = public.get_current_user_school_id()
    AND (
      user_id = (SELECT auth.uid())
      OR user_id IS NULL
      OR public.get_current_user_role() = 'Admin'
    )
  );

DROP POLICY IF EXISTS "Staff can broadcast notifications" ON public.notifications;
CREATE POLICY "Staff can broadcast notifications"
  ON public.notifications FOR INSERT
  TO authenticated
  WITH CHECK (
    school_id = public.get_current_user_school_id()
    AND public.get_current_user_role() IN ('Class Representative', 'Lecturer', 'Admin')
  );

DROP POLICY IF EXISTS "Users can mark own notifications as read" ON public.notifications;
CREATE POLICY "Users can mark own notifications as read"
  ON public.notifications FOR UPDATE
  TO authenticated
  USING (
    school_id = public.get_current_user_school_id()
    AND user_id = (SELECT auth.uid())
  )
  WITH CHECK (
    school_id = public.get_current_user_school_id()
    AND user_id = (SELECT auth.uid())
  );

-- ==============================================================================
-- 3. SUPABASE STORAGE HARDENING
-- ==============================================================================

-- 3a. Remove image/svg+xml from avatars bucket to prevent stored SVG XSS
UPDATE storage.buckets
SET allowed_mime_types = ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/gif']
WHERE id = 'avatars';

-- 3b. Enforce school-tenant folder isolation on resources bucket
DROP POLICY IF EXISTS "Resources are downloadable by authenticated users" ON storage.objects;
CREATE POLICY "Resources are downloadable by authenticated users"
  ON storage.objects FOR SELECT
  TO authenticated
  USING (
    bucket_id = 'resources'
    AND (storage.foldername(name))[1] = public.get_current_user_school_id()::text
  );

DROP POLICY IF EXISTS "Users can upload resource documents to their folder" ON storage.objects;
CREATE POLICY "Users can upload resource documents to their folder"
  ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'resources'
    AND (SELECT auth.uid()) IS NOT NULL
    AND (storage.foldername(name))[1] = public.get_current_user_school_id()::text
  );

DROP POLICY IF EXISTS "Resource uploader and admins can delete resource files" ON storage.objects;
CREATE POLICY "Resource uploader and admins can delete resource files"
  ON storage.objects FOR DELETE
  TO authenticated
  USING (
    bucket_id = 'resources'
    AND (storage.foldername(name))[1] = public.get_current_user_school_id()::text
    AND (owner = (SELECT auth.uid()) OR public.get_current_user_role() = 'Admin')
  );

-- 3c. Enforce school-tenant isolation on assignments bucket via parent assignment
DROP POLICY IF EXISTS "Students and staff access assignment submissions" ON storage.objects;
CREATE POLICY "Students and staff access assignment submissions"
  ON storage.objects FOR SELECT
  TO authenticated
  USING (
    bucket_id = 'assignments'
    AND (
      (storage.foldername(name))[2] = (SELECT auth.uid())::text
      OR (
        public.get_current_user_role() IN ('Lecturer', 'Admin')
        AND EXISTS (
          SELECT 1 FROM public.assignments a
          WHERE a.id::text = (storage.foldername(name))[1]
            AND a.school_id = public.get_current_user_school_id()
        )
      )
    )
  );

DROP POLICY IF EXISTS "Students can upload assignment submissions" ON storage.objects;
CREATE POLICY "Students can upload assignment submissions"
  ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'assignments'
    AND (storage.foldername(name))[2] = (SELECT auth.uid())::text
    AND EXISTS (
      SELECT 1 FROM public.assignments a
      WHERE a.id::text = (storage.foldername(name))[1]
        AND a.school_id = public.get_current_user_school_id()
    )
  );
