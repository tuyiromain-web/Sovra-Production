/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from "react";
import { 
  User, Shield, CheckCircle, Upload, ChevronRight
} from "lucide-react";
import { UserProfile, UserRole } from "../types";
import { RenderAvatar } from "./AvatarHelper";

interface ProfileTabProps {
  currentUser: UserProfile;
  profiles: Record<UserRole, UserProfile>;
  onChangeProfile: (updatedProfile: UserProfile) => void;
  onRoleChange: (newRole: UserRole) => void;
}

export function getRankName(level: number): string {
  if (level <= 1) return "Pharmacy Apprentice";
  if (level === 2) return "Apothecary Scholar";
  if (level === 3) return "Clinical Therapeutics Specialist";
  if (level === 4) return "Medicinal Chemistry Researcher";
  return "Master of Clinical Pharmacy";
}

export default function ProfileTab({
  currentUser,
  profiles,
  onChangeProfile,
  onRoleChange
}: ProfileTabProps) {
  const [name, setName] = useState(currentUser.name);
  const [email, setEmail] = useState(currentUser.email);
  const [studentId, setStudentId] = useState(currentUser.studentId);
  const [academicYear, setAcademicYear] = useState(currentUser.academicYear);
  const [avatarUrl, setAvatarUrl] = useState(currentUser.avatarUrl || "");
  
  const [successMsg, setSuccessMsg] = useState("");
  const [roleNotice, setRoleNotice] = useState("");

  // Keep local state in sync when active level/profile changes
  useEffect(() => {
    setName(currentUser.name);
    setEmail(currentUser.email);
    setStudentId(currentUser.studentId);
    setAcademicYear(currentUser.academicYear);
    setAvatarUrl(currentUser.avatarUrl || "");
  }, [currentUser]);

  const handleUpdate = (e: React.FormEvent) => {
    e.preventDefault();

    const updatedProfile: UserProfile = {
      ...currentUser,
      name,
      email,
      studentId,
      academicYear,
      avatarUrl: avatarUrl ? avatarUrl : undefined
    };

    onChangeProfile(updatedProfile);

    setSuccessMsg("Academic profile updated successfully!");
    setTimeout(() => setSuccessMsg(""), 4500);
  };

  // Client-side role switching is disabled; roles are strictly enforced by Supabase RBAC & RLS.
  const handleRoleSwitchDisabled = (_requestedRole: UserRole) => {
    setRoleNotice("Role changes are disabled on the client and must be provisioned by an institutional Admin via Supabase.");
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 1.5 * 1024 * 1024) {
        alert("Image size is too large! Please upload a profile picture under 1.5MB.");
        return;
      }
      const reader = new FileReader();
      reader.onload = (event) => {
        if (event.target?.result) {
          setAvatarUrl(event.target.result as string);
        }
      };
      reader.readAsDataURL(file);
    }
  };

  return (
    <div id="profile-tab-section" className="space-y-6 max-w-4xl mx-auto animate-fade-in relative pb-12 text-[#F8FAFC]">
      
      {/* Success Notification */}
      {successMsg && (
        <div className="bg-[#10B981]/15 border border-[#10B981]/30 text-[#10B981] rounded-xl p-4 flex items-center justify-between gap-3 animate-fade-in text-left">
          <div className="flex items-center gap-3">
            <CheckCircle className="w-5 h-5 text-[#10B981] shrink-0" />
            <span className="text-xs font-mono font-semibold">{successMsg}</span>
          </div>
          <span className="text-[10px] font-mono font-bold bg-[#10B981]/20 text-[#10B981] px-2.5 py-0.5 rounded-full border border-[#10B981]/30">
            PROFILE SYNCHRONIZED
          </span>
        </div>
      )}

      {/* Server-Enforced Role Status (Read-Only) */}
      <div className="bg-glass rounded-2xl border border-white/8 p-6 text-left space-y-3 shadow-md">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <Shield className="w-5 h-5 text-[#38BDF8]" />
            <h3 className="font-bold text-base text-[#F8FAFC]">Verified Workspace Role</h3>
          </div>
          <span className="text-[10px] font-mono font-bold bg-[#0284C7]/15 text-[#38BDF8] border border-[#0284C7]/30 px-3 py-1 rounded-full uppercase tracking-wider">
            {currentUser.role}
          </span>
        </div>
        <p className="text-xs text-[#94A3B8] leading-relaxed">
          Role permissions are enforced server-side by Supabase Row Level Security. Contact your institution administrator if your role needs updating.
        </p>
        {roleNotice && (
          <p className="text-[11px] text-[#EC407A] font-mono">{roleNotice}</p>
        )}
        <button
          type="button"
          onClick={() => handleRoleSwitchDisabled(currentUser.role)}
          className="hidden"
          aria-hidden="true"
        />
      </div>

      {/* Main Profile Identity Details Form */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 text-left">
        
        {/* Left Column: Visual Avatar Card */}
        <div className="space-y-6">
          <div className="bg-glass rounded-2xl border border-white/8 p-6 flex flex-col items-center justify-center text-center space-y-5 shadow-md">
            
            <div className="relative group cursor-pointer">
              <input
                type="file"
                accept="image/*"
                onChange={handleFileUpload}
                className="hidden"
                id="avatar-direct-upload"
              />
              <label htmlFor="avatar-direct-upload" className="cursor-pointer block relative">
                <div className="relative overflow-hidden rounded-2xl">
                  <RenderAvatar avatarUrl={avatarUrl} name={name} sizeClass="w-24 h-24 text-4xl" textClass="text-4xl font-bold" iconClass="w-10 h-10" />
                  <div className="absolute inset-0 bg-black/60 rounded-2xl flex flex-col items-center justify-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity duration-200">
                    <Upload className="w-5 h-5 text-white animate-pulse" />
                    <span className="text-[9px] text-white font-mono font-bold uppercase tracking-wider">Upload Photo</span>
                  </div>
                </div>
                <span className="absolute -bottom-1 -right-1 p-1.5 bg-[#0284C7] text-white rounded-full border-2 border-[#111418] shadow-sm group-hover:scale-110 transition-transform">
                  <Upload className="w-3.5 h-3.5" />
                </span>
              </label>
            </div>

            <div className="space-y-1">
              <h4 className="font-bold text-[#F8FAFC] text-lg">{name}</h4>
              <p className="text-[10px] font-mono font-bold bg-[#0284C7]/15 text-[#38BDF8] border border-[#0284C7]/30 px-3 py-0.5 rounded-full inline-block uppercase tracking-wider">
                {currentUser.role}
              </p>
              {currentUser.role !== "Class Representative" && (
                <p className="text-[10px] text-[#94A3B8] font-mono block mt-1">ID: {currentUser.studentId}</p>
              )}
            </div>

            <div className="w-full border-t border-white/8 pt-4 text-xs text-[#94A3B8] space-y-2">
              <div className="flex justify-between font-mono">
                <span>Department:</span>
                <strong className="text-[#F8FAFC]">Pharmacy</strong>
              </div>
              <div className="flex justify-between font-mono">
                <span>Academic level:</span>
                <strong className="text-[#F8FAFC]">{currentUser.academicYear}</strong>
              </div>
              <div className="flex justify-between font-mono">
                <span>Institution:</span>
                <strong className="text-[#F8FAFC]">INES-Ruhengeri</strong>
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: Profile Form */}
        <div className="md:col-span-2 space-y-6">
          <div className="bg-glass rounded-2xl border border-white/8 p-6 shadow-md">
            <h3 className="font-bold text-[#F8FAFC] text-base mb-4 flex items-center gap-2 border-b border-white/8 pb-3">
              <User className="w-5 h-5 text-[#38BDF8]" />
              <span>Edit Academic Profile Information</span>
            </h3>

            <form onSubmit={handleUpdate} className="space-y-5">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className={currentUser.role === "Class Representative" ? "md:col-span-2" : ""}>
                  <label className="block text-[10px] font-bold text-[#94A3B8] mb-1.5 uppercase tracking-wider font-mono">Full Name</label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full bg-[#0E1626] border border-white/10 rounded-xl px-4 py-2.5 text-xs focus:outline-none focus:border-[#0284C7] text-[#F8FAFC]"
                  />
                </div>

                {currentUser.role !== "Class Representative" && (
                  <div>
                    <label className="block text-[10px] font-bold text-[#94A3B8] mb-1.5 uppercase tracking-wider font-mono">Student ID / Registration ID</label>
                    <input
                      type="text"
                      required
                      value={studentId}
                      onChange={(e) => setStudentId(e.target.value)}
                      className="w-full bg-[#0E1626] border border-white/10 rounded-xl px-4 py-2.5 text-xs focus:outline-none focus:border-[#0284C7] text-[#F8FAFC] font-mono"
                    />
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[10px] font-bold text-[#94A3B8] mb-1.5 uppercase tracking-wider font-mono">Official Email Address</label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full bg-[#0E1626] border border-white/10 rounded-xl px-4 py-2.5 text-xs focus:outline-none focus:border-[#0284C7] text-[#F8FAFC] font-mono"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-[#94A3B8] mb-1.5 uppercase tracking-wider font-mono">Current Level / Year</label>
                  <select
                    value={academicYear}
                    onChange={(e) => setAcademicYear(e.target.value)}
                    className="w-full bg-[#0E1626] border border-white/10 rounded-xl px-4 py-2.5 text-xs focus:outline-none focus:border-[#0284C7] text-[#F8FAFC] cursor-pointer"
                  >
                    <option value="Year 1">Year 1</option>
                    <option value="Year 2">Year 2</option>
                    <option value="Year 3">Year 3</option>
                    <option value="Year 4">Year 4</option>
                    <option value="Year 5">Year 5</option>
                  </select>
                </div>
              </div>

              <button
                type="submit"
                className="blue-gradient-btn text-white font-bold px-6 py-3 rounded-xl text-xs transition-all cursor-pointer flex items-center gap-2 shadow-md glow-blue-sm"
              >
                <span>Save Profile Changes</span>
                <ChevronRight className="w-4 h-4 text-white" />
              </button>
            </form>
          </div>
        </div>

      </div>

    </div>
  );
}
