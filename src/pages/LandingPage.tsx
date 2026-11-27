/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useRef, useState } from "react";
import { ThemeToggle } from "../components/ui/ThemeToggle";
import TenantIsolationDiagram from "../components/diagrams/TenantIsolationDiagram";
import AcademicDocPipelineDiagram from "../components/diagrams/AcademicDocPipelineDiagram";
import { fetchSchools, type SchoolRow } from "../services/supabaseApi";

type DirectorySchool = Pick<SchoolRow, "id" | "name" | "code" | "domain">;

const FALLBACK_SCHOOLS: DirectorySchool[] = [
  {
    id: "00000000-0000-0000-0000-000000000001",
    name: "INES-Ruhengeri Applied Sciences",
    code: "INES",
    domain: "ines.ac.rw",
  },
  {
    id: "00000000-0000-0000-0000-000000000002",
    name: "Kigali College of Science",
    code: "KCS",
    domain: "kcs.ac.rw",
  },
];

export interface LandingPageProps {
  onNavigateToLogin: () => void;
  onNavigateToSignUp: () => void;
  onEnterWorkspace?: (schoolId?: string) => void;
}

export const LandingPage: React.FC<LandingPageProps> = ({
  onNavigateToLogin,
  onNavigateToSignUp,
  onEnterWorkspace,
}) => {
  const [selectedDirectionTab, setSelectedDirectionTab] = useState<number>(0);
  const [canvasActiveTool, setCanvasActiveTool] = useState<"pen" | "highlight" | "stamp" | "eraser">("pen");
  const [canvasNotes, setCanvasNotes] = useState<Array<{ id: number; text: string; x: number; y: number; author: string }>>([
    { id: 1, text: "Curriculum matches 2026 academic standards", x: 28, y: 35, author: "Dr. Jane Cooper" },
    { id: 2, text: "Clinical hours verified by department board", x: 65, y: 60, author: "Prof. Wade Warren" },
  ]);
  const [showSearchModal, setShowSearchModal] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [schools, setSchools] = useState<DirectorySchool[]>(FALLBACK_SCHOOLS);
  const [schoolsLoading, setSchoolsLoading] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const searchTriggerRef = useRef<HTMLButtonElement | null>(null);
  const wasSearchOpenRef = useRef(false);

  useEffect(() => {
    let active = true;
    const loadSchools = async () => {
      setSchoolsLoading(true);
      try {
        const rows = await fetchSchools();
        if (!active) return;
        if (rows && rows.length > 0) {
          setSchools(
            rows.map((row) => ({
              id: row.id,
              name: row.name,
              code: row.code,
              domain: row.domain,
            }))
          );
        } else {
          setSchools(FALLBACK_SCHOOLS);
        }
      } catch {
        if (active) setSchools(FALLBACK_SCHOOLS);
      } finally {
        if (active) setSchoolsLoading(false);
      }
    };
    loadSchools();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!mobileNavOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMobileNavOpen(false);
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [mobileNavOpen]);

  useEffect(() => {
    if (showSearchModal) {
      wasSearchOpenRef.current = true;
      const handleKeyDown = (e: KeyboardEvent) => {
        if (e.key === "Escape") setShowSearchModal(false);
      };
      window.addEventListener("keydown", handleKeyDown);
      return () => window.removeEventListener("keydown", handleKeyDown);
    } else if (wasSearchOpenRef.current) {
      wasSearchOpenRef.current = false;
      searchTriggerRef.current?.focus();
    }
  }, [showSearchModal]);

  const openAuth = (mode: "login" | "signup") => {
    if (mode === "signup") {
      onNavigateToSignUp();
    } else {
      onNavigateToLogin();
    }
  };

  const placeCanvasNote = (x: number, y: number) => {
    const label =
      canvasActiveTool === "stamp"
        ? "Approved by Curriculum Chair"
        : canvasActiveTool === "highlight"
        ? "Highlighted learning outcome"
        : "Verified syllabus learning objective";
    const newNote = {
      id: Date.now(),
      text: label,
      x: Math.max(12, Math.min(82, x)),
      y: Math.max(16, Math.min(80, y)),
      author: "Reviewer",
    };
    setCanvasNotes((prev) => [...prev.slice(-3), newNote]);
  };

  const addCanvasNote = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = Math.round(((e.clientX - rect.left) / rect.width) * 100);
    const y = Math.round(((e.clientY - rect.top) / rect.height) * 100);
    placeCanvasNote(x, y);
  };

  const directions = [
    {
      badge: "Degree Program",
      title: "Applied Pharmacology",
      duration: "4 years of clinical study",
      studentsCount: "420 Students",
      image: "https://images.unsplash.com/photo-1576091160399-112ba8d25d1d?auto=format&fit=crop&w=700&q=80",
      description:
        "Pharmaceutical chemistry, clinical dosage modeling, laboratory pharmacokinetics, and healthcare regulatory compliance.",
    },
    {
      badge: "Degree Program",
      title: "Distributed Systems & AI",
      duration: "3 years of software engineering",
      studentsCount: "680 Students",
      image: "https://images.unsplash.com/photo-1522071820081-009f0129c71c?auto=format&fit=crop&w=700&q=80",
      description:
        "Modern network architectures, database design, machine learning pipelines, and verified algorithmic computation.",
    },
    {
      badge: "Clinical Track",
      title: "Clinical Medicine & Surgery",
      duration: "5 years of hospital rotation",
      studentsCount: "310 Students",
      image: "https://images.unsplash.com/photo-1581056771107-24ca5f033842?auto=format&fit=crop&w=700&q=80",
      description:
        "Internal medicine, pathology, surgical rounds, diagnostics, and patient care ethics in university teaching hospitals.",
    },
  ];

  const normalizedQuery = searchQuery.trim().toLowerCase();
  const searchableSchools = schools.filter((item) => {
    if (!normalizedQuery) return true;
    return (
      item.name.toLowerCase().includes(normalizedQuery) ||
      item.code.toLowerCase().includes(normalizedQuery) ||
      (item.domain ?? "").toLowerCase().includes(normalizedQuery)
    );
  });

  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--ink)] font-sans antialiased transition-colors duration-150 selection:bg-[var(--accent)] selection:text-white">
      {/* 1. Header: Minimal Rectangular Academic Navigation */}
      <header className="sticky top-0 z-40 w-full border-b border-[var(--border)] bg-[var(--bg)]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 sm:h-20 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <a href="#" className="flex items-center gap-2 group">
              <span className="font-sans font-bold text-xl sm:text-2xl tracking-[-0.03em] text-[var(--ink)] group-hover:text-[var(--accent)] transition-colors">
                SOVRA
              </span>
            </a>
          </div>

          <nav
            aria-label="Primary navigation"
            className="hidden lg:flex items-center border border-[var(--border)] bg-[var(--surface)] text-xs font-medium text-[var(--ink-muted)] divide-x divide-[var(--border)]"
          >
            <a href="#product" className="px-4 py-2 hover:text-[var(--ink)] hover:bg-[var(--bg)] transition-colors">
              Product
            </a>
            <a href="#features" className="px-4 py-2 hover:text-[var(--ink)] hover:bg-[var(--bg)] transition-colors">
              Features
            </a>
            <a href="#future" className="px-4 py-2 hover:text-[var(--ink)] hover:bg-[var(--bg)] transition-colors">
              Future Products
            </a>
            <a href="#about" className="px-4 py-2 hover:text-[var(--ink)] hover:bg-[var(--bg)] transition-colors">
              About
            </a>
          </nav>

          <div className="flex items-center gap-2 sm:gap-3">
            <button
              ref={searchTriggerRef}
              type="button"
              onClick={() => setShowSearchModal(true)}
              aria-label="Search campus directory"
              className="w-11 h-11 sm:w-9 sm:h-9 flex items-center justify-center border border-[var(--border)] bg-[var(--surface)] text-[var(--ink-muted)] hover:text-[var(--ink)] hover:border-[var(--ink)] transition-colors cursor-pointer"
            >
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
            </button>

            <button
              type="button"
              onClick={() => openAuth("login")}
              className="hidden sm:inline-flex min-h-[44px] sm:min-h-[38px] items-center border border-[var(--border)] bg-[var(--bg)] hover:border-[var(--ink)] text-xs font-semibold text-[var(--ink)] px-4 py-2 transition-colors cursor-pointer"
            >
              Sign In
            </button>

            <button
              type="button"
              onClick={onNavigateToSignUp}
              className="hidden sm:inline-flex min-h-[44px] sm:min-h-[38px] items-center bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[var(--accent-contrast)] px-4 py-2 text-xs font-semibold tracking-tight transition-colors cursor-pointer whitespace-nowrap"
            >
              Join Your University
            </button>

            <button
              type="button"
              onClick={() => setMobileNavOpen((prev) => !prev)}
              aria-label={mobileNavOpen ? "Close navigation menu" : "Open navigation menu"}
              aria-expanded={mobileNavOpen}
              className="lg:hidden w-11 h-11 flex items-center justify-center border border-[var(--border)] bg-[var(--surface)] text-[var(--ink)] hover:border-[var(--ink)] transition-colors cursor-pointer"
            >
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.75}>
                {mobileNavOpen ? (
                  <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                ) : (
                  <path strokeLinecap="round" strokeLinejoin="round" d="M4 7h16M4 12h16M4 17h16" />
                )}
              </svg>
            </button>
          </div>
        </div>

        {/* Mobile & Tablet Rectangular Navigation Drawer */}
        {mobileNavOpen && (
          <div className="lg:hidden border-t border-[var(--border)] bg-[var(--bg)] px-4 sm:px-6 py-4 space-y-4">
            <nav aria-label="Mobile navigation" className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              <a
                href="#product"
                onClick={() => setMobileNavOpen(false)}
                className="min-h-[44px] flex items-center justify-center border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-xs font-medium text-[var(--ink)] hover:border-[var(--accent)] transition-colors"
              >
                Product
              </a>
              <a
                href="#features"
                onClick={() => setMobileNavOpen(false)}
                className="min-h-[44px] flex items-center justify-center border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-xs font-medium text-[var(--ink)] hover:border-[var(--accent)] transition-colors"
              >
                Features
              </a>
              <a
                href="#future"
                onClick={() => setMobileNavOpen(false)}
                className="min-h-[44px] flex items-center justify-center border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-xs font-medium text-[var(--ink)] hover:border-[var(--accent)] transition-colors"
              >
                Future Products
              </a>
              <a
                href="#about"
                onClick={() => setMobileNavOpen(false)}
                className="min-h-[44px] flex items-center justify-center border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-xs font-medium text-[var(--ink)] hover:border-[var(--accent)] transition-colors"
              >
                About
              </a>
            </nav>

            <div className="sm:hidden flex flex-col gap-2 pt-2 border-t border-[var(--border)]">
              <button
                type="button"
                onClick={() => {
                  setMobileNavOpen(false);
                  openAuth("login");
                }}
                className="min-h-[44px] w-full border border-[var(--border)] bg-[var(--surface)] text-xs font-semibold text-[var(--ink)] px-4 py-2.5 cursor-pointer"
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => {
                  setMobileNavOpen(false);
                  onNavigateToSignUp();
                }}
                className="min-h-[44px] w-full bg-[var(--accent)] text-[var(--accent-contrast)] text-xs font-semibold px-4 py-2.5 cursor-pointer"
              >
                Join Your University
              </button>
            </div>
          </div>
        )}
      </header>

      {/* 2. Hero Section: Rectangular Editorial Grid */}
      <section className="py-12 sm:py-20 border-b border-[var(--border)] bg-[var(--bg)]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-center">
            {/* Left Headline & Academic Subtitle */}
            <div className="lg:col-span-6 space-y-6 sm:space-y-8">
              <h1 className="font-sans font-bold text-4xl sm:text-6xl lg:text-7xl leading-[1.04] tracking-[-0.03em] text-[var(--ink)]">
                The private campus hub for your university.
              </h1>

              <p className="text-base sm:text-lg text-[var(--ink-muted)] leading-relaxed max-w-xl font-normal">
                Where students access verified lecture notes, professors organize course syllabi, and departments organize learning materials in one private space.
              </p>

              {/* Rectangular Action CTAs */}
              <div className="flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center gap-3 pt-1">
                <button
                  type="button"
                  onClick={onNavigateToSignUp}
                  className="w-full sm:w-auto min-h-[44px] bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[var(--accent-contrast)] px-7 py-3 text-sm font-semibold tracking-tight transition-colors cursor-pointer"
                >
                  Join Your University
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (onEnterWorkspace) onEnterWorkspace();
                    else openAuth("login");
                  }}
                  className="w-full sm:w-auto min-h-[44px] border border-[var(--border)] bg-[var(--surface)] text-[var(--ink)] hover:border-[var(--ink)] px-6 py-3 text-sm font-semibold transition-colors cursor-pointer"
                >
                  Open Campus Portal
                </button>
              </div>

              {/* Role-Specific Highlights */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-6 border-t border-[var(--border)]">
                <div className="space-y-1">
                  <span className="text-xs font-semibold text-[var(--ink)]">For Students</span>
                  <p className="text-xs text-[var(--ink-muted)] leading-normal">
                    Verified course syllabi, past exam papers, and class notes in one clean library.
                  </p>
                </div>
                <div className="space-y-1">
                  <span className="text-xs font-semibold text-[var(--ink)]">For Lecturers</span>
                  <p className="text-xs text-[var(--ink-muted)] leading-normal">
                    Publish faculty documentation, organize course matrices, and curate verified resource vaults.
                  </p>
                </div>
                <div className="space-y-1">
                  <span className="text-xs font-semibold text-[var(--ink)]">For Universities</span>
                  <p className="text-xs text-[var(--ink-muted)] leading-normal">
                    A private academic hub reserved strictly for enrolled students and faculty.
                  </p>
                </div>
              </div>
            </div>

            {/* Right: Rectangular Academic Preview Frame */}
            <div className="lg:col-span-6">
              <div className="border border-[var(--border)] bg-[var(--surface)] p-4 sm:p-6 space-y-4">
                <div className="relative overflow-hidden aspect-[4/3] bg-[var(--bg)] border border-[var(--border)] group">
                  <img
                    src="https://images.unsplash.com/photo-1523240795612-9a054b0db644?auto=format&fit=crop&w=1000&q=80"
                    alt="University students collaborating on academic coursework"
                    className="w-full h-full object-cover object-center group-hover:scale-105 transition-transform duration-500"
                    loading="eager"
                  />
                  <div className="absolute bottom-3 left-3 right-3 flex flex-wrap items-center justify-between gap-2 text-xs text-white">
                    <span className="border border-white/25 bg-black/85 px-3 py-1 font-medium">
                      INES Applied Sciences &bull; Cohort 2026
                    </span>
                    <span className="bg-[var(--accent)] text-white font-semibold px-2.5 py-1 text-[11px]">
                      Active Semester
                    </span>
                  </div>
                </div>

                {/* Bottom Rectangular Info Strip */}
                <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-stretch">
                  <div className="sm:col-span-8 border border-[var(--border)] bg-[var(--bg)] p-4 flex items-center justify-between gap-3">
                    <div className="space-y-1 min-w-0">
                      <div className="font-sans text-sm font-bold text-[var(--ink)] truncate">
                        Cohort B2 &bull; Faculty of Sciences
                      </div>
                      <div className="text-xs text-[var(--ink-muted)] tabular-nums">
                        34 Enrolled Students &bull; 14 Verified Syllabi
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => openAuth("login")}
                      aria-label="Open Cohort Roster"
                      className="w-10 h-10 border border-[var(--border)] bg-[var(--surface)] text-[var(--ink)] hover:border-[var(--accent)] hover:text-[var(--accent)] flex items-center justify-center transition-colors cursor-pointer shrink-0"
                    >
                      <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 17L17 7M17 7H7M17 7V17" />
                      </svg>
                    </button>
                  </div>

                  <div className="sm:col-span-4 border border-[var(--border)] bg-[var(--bg)] p-4 flex flex-col items-center justify-center text-center">
                    <span className="text-xs font-bold tracking-wider uppercase text-[var(--accent)] tabular-nums">
                      100% Verified
                    </span>
                    <span className="text-[11px] text-[var(--ink-muted)] mt-1">
                      Faculty Approved
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 3. Product Section: Dedicated Campus Spaces (#product) */}
      <section id="product" className="py-16 sm:py-24 border-b border-[var(--border)] bg-[var(--surface)]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
          <div className="max-w-3xl space-y-3">
            <h2 className="font-sans font-bold text-3xl sm:text-5xl text-[var(--ink)] tracking-[-0.03em]">
              Dedicated campus spaces for every school
            </h2>
            <p className="text-sm sm:text-base text-[var(--ink-muted)] leading-relaxed">
              Every university on Sovra receives its own dedicated digital campus. Course materials, student records, and faculty reviews remain completely private to your institution—accessible only by verified campus email addresses.
            </p>
          </div>

          <TenantIsolationDiagram />
        </div>
      </section>

      {/* 4. Features Section: Core Academic Pillars (#features) */}
      <section id="features" className="py-16 sm:py-24 border-b border-[var(--border)] bg-[var(--bg)]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-16">
          <div className="max-w-3xl space-y-3">
            <h2 className="font-sans font-bold text-3xl sm:text-5xl text-[var(--ink)] tracking-[-0.03em]">
              Everything students and faculty need to excel
            </h2>
            <p className="text-sm sm:text-base text-[var(--ink-muted)] leading-relaxed">
              Designed around the everyday needs of university life—from first-day syllabus orientation to final exam revision.
            </p>
          </div>

          {/* 4 Rectangular Core Pillars Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="p-6 sm:p-8 border border-[var(--border)] bg-[var(--surface)] space-y-4 hover:border-[var(--accent)] transition-colors">
              <span className="font-sans text-xl sm:text-2xl font-bold text-[var(--ink)] tracking-tight block">
                01 / Courses &amp; Faculty Documentation
              </span>
              <p className="text-sm text-[var(--ink-muted)] leading-relaxed">
                Structured course matrices, academic year tracks (Year 1&ndash;Year 5), credit definitions, and faculty-authored documentation maintained inside your institutional ledger.
              </p>
              <ul className="text-xs text-[var(--ink-muted)] space-y-2 pt-3 border-t border-[var(--border)]">
                <li>&bull; Standardized course codes, credits, and curriculum outlines</li>
                <li>&bull; Centralized faculty documentation ledger with reader drawer</li>
                <li>&bull; Direct publishing workflows for verified teaching staff</li>
              </ul>
            </div>

            <div className="p-6 sm:p-8 border border-[var(--border)] bg-[var(--surface)] space-y-4 hover:border-[var(--accent)] transition-colors">
              <span className="font-sans text-xl sm:text-2xl font-bold text-[var(--ink)] tracking-tight block">
                02 / Shared Resource Vault
              </span>
              <p className="text-sm text-[var(--ink-muted)] leading-relaxed">
                Official lecture slides, past examination papers, reference books, lab reports, and syllabi organized by academic year and course code.
              </p>
              <ul className="text-xs text-[var(--ink-muted)] space-y-2 pt-3 border-t border-[var(--border)]">
                <li>&bull; Filterable by category, course code, and academic year</li>
                <li>&bull; Faculty approval controls for verified study materials</li>
                <li>&bull; Direct file downloads for uninterrupted offline study</li>
              </ul>
            </div>

            <div className="p-6 sm:p-8 border border-[var(--border)] bg-[var(--surface)] space-y-4 hover:border-[var(--accent)] transition-colors">
              <span className="font-sans text-xl sm:text-2xl font-bold text-[var(--ink)] tracking-tight block">
                03 / Members &amp; Role Governance
              </span>
              <p className="text-sm text-[var(--ink-muted)] leading-relaxed">
                Clear institutional directories separating Admins, Lecturers, Class Representatives, and Students within your university&apos;s isolated tenant.
              </p>
              <ul className="text-xs text-[var(--ink-muted)] space-y-2 pt-3 border-t border-[var(--border)]">
                <li>&bull; Role-based permissions enforced at the database level</li>
                <li>&bull; Verified campus member roster by academic year</li>
                <li>&bull; Dedicated tenant switcher for multi-campus administration</li>
              </ul>
            </div>

            <div className="p-6 sm:p-8 border border-[var(--border)] bg-[var(--surface)] space-y-4 hover:border-[var(--accent)] transition-colors">
              <span className="font-sans text-xl sm:text-2xl font-bold text-[var(--ink)] tracking-tight block">
                04 / Workspace Overview &amp; Settings
              </span>
              <p className="text-sm text-[var(--ink-muted)] leading-relaxed">
                A focused 6-tab academic workspace combining live institutional metrics in Overview with academic year filtering and profile preferences in Settings.
              </p>
              <ul className="text-xs text-[var(--ink-muted)] space-y-2 pt-3 border-t border-[var(--border)]">
                <li>&bull; Live counts of courses, faculty docs, vault resources, and members</li>
                <li>&bull; Consistent Year 1&ndash;Year 5 academic cohort filtering</li>
                <li>&bull; Pure White and OLED Dark editorial reading modes</li>
              </ul>
            </div>
          </div>

          {/* Interactive Document Lifecycle Diagram */}
          <div className="space-y-6 pt-8 border-t border-[var(--border)]">
            <div className="max-w-2xl space-y-2">
              <h3 className="font-sans font-bold text-2xl sm:text-3xl text-[var(--ink)] tracking-[-0.03em]">
                How course materials move through your university
              </h3>
              <p className="text-xs sm:text-sm text-[var(--ink-muted)] leading-relaxed">
                From a lecturer&apos;s initial syllabus draft to faculty review and instant student delivery across the campus.
              </p>
            </div>
            <AcademicDocPipelineDiagram />
          </div>

          {/* Directions of Study (Rectangular Cards) */}
          <div className="space-y-8 pt-8 border-t border-[var(--border)]">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div className="max-w-2xl space-y-2">
                <h3 className="font-sans font-bold text-2xl sm:text-3xl text-[var(--ink)] tracking-[-0.03em]">
                  Featured academic directions
                </h3>
                <p className="text-xs sm:text-sm text-[var(--ink-muted)] leading-relaxed">
                  Accredited curricula designed for hands-on learning and professional preparation.
                </p>
              </div>

              <div className="flex items-center gap-1.5">
                {directions.map((dir, idx) => (
                  <button
                    key={dir.title}
                    type="button"
                    onClick={() => setSelectedDirectionTab(idx)}
                    aria-label={`Select program ${idx + 1}`}
                    className={`h-2 transition-all cursor-pointer ${
                      selectedDirectionTab === idx
                        ? "w-8 bg-[var(--accent)]"
                        : "w-3 bg-[var(--border)] hover:bg-[var(--ink-muted)]"
                    }`}
                  />
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {directions.map((dir, idx) => {
                const isSelected = selectedDirectionTab === idx;
                return (
                  <div
                    key={dir.title}
                    className={`border bg-[var(--surface)] p-6 flex flex-col justify-between transition-colors group ${
                      isSelected ? "border-[var(--accent)]" : "border-[var(--border)] hover:border-[var(--ink)]"
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between mb-5">
                        <span className="border border-[var(--border)] bg-[var(--bg)] px-2.5 py-1 text-[11px] font-semibold text-[var(--ink)]">
                          {dir.badge}
                        </span>
                        <button
                          type="button"
                          onClick={() => openAuth("login")}
                          aria-label={`Explore ${dir.title}`}
                          className="w-9 h-9 border border-[var(--border)] bg-[var(--bg)] text-[var(--ink)] hover:border-[var(--accent)] hover:text-[var(--accent)] flex items-center justify-center transition-colors cursor-pointer"
                        >
                          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 17L17 7M17 7H7M17 7V17" />
                          </svg>
                        </button>
                      </div>

                      <h4 className="font-sans text-xl sm:text-2xl font-bold text-[var(--ink)] tracking-tight mb-1">
                        {dir.title}
                      </h4>
                      <div className="text-xs font-medium text-[var(--ink-muted)] mb-3 tabular-nums">
                        {dir.duration} &bull; {dir.studentsCount}
                      </div>
                      <p className="text-xs leading-relaxed text-[var(--ink-muted)] mb-6">
                        {dir.description}
                      </p>
                    </div>

                    <div className="overflow-hidden aspect-[16/10] bg-[var(--bg)] border border-[var(--border)] mt-auto">
                      <img
                        src={dir.image}
                        alt={dir.title}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                        loading="lazy"
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Collaborative Academic Review Board */}
          <div className="space-y-6 pt-8 border-t border-[var(--border)]">
            <div className="max-w-2xl space-y-2">
              <h3 className="font-sans font-bold text-2xl sm:text-3xl text-[var(--ink)] tracking-[-0.03em]">
                Collaborative curriculum review
              </h3>
              <p className="text-xs sm:text-sm text-[var(--ink-muted)] leading-relaxed">
                Faculty boards and lecturers review learning objectives together before releasing course materials to students.
              </p>
            </div>

            <div className="border border-[var(--border)] bg-[var(--surface)] p-5 sm:p-8 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border)] pb-4">
                <div className="flex items-center border border-[var(--border)] bg-[var(--bg)] divide-x divide-[var(--border)]">
                  <button
                    type="button"
                    onClick={() => setCanvasActiveTool("pen")}
                    aria-label="Draw Annotation Pen"
                    className={`min-h-[38px] px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                      canvasActiveTool === "pen"
                        ? "bg-[var(--accent)] text-white"
                        : "text-[var(--ink-muted)] hover:text-[var(--ink)]"
                    }`}
                    title="Annotation Note"
                  >
                    Note
                  </button>
                  <button
                    type="button"
                    onClick={() => setCanvasActiveTool("highlight")}
                    aria-label="Highlighter Tool"
                    className={`min-h-[38px] px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                      canvasActiveTool === "highlight"
                        ? "bg-[var(--accent)] text-white"
                        : "text-[var(--ink-muted)] hover:text-[var(--ink)]"
                    }`}
                    title="Highlight"
                  >
                    Highlight
                  </button>
                  <button
                    type="button"
                    onClick={() => setCanvasActiveTool("stamp")}
                    aria-label="Approval Seal"
                    className={`min-h-[38px] px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                      canvasActiveTool === "stamp"
                        ? "bg-[var(--accent)] text-white"
                        : "text-[var(--ink-muted)] hover:text-[var(--ink)]"
                    }`}
                    title="Approve"
                  >
                    Approve
                  </button>
                  <button
                    type="button"
                    onClick={() => setCanvasNotes([])}
                    aria-label="Clear annotations"
                    className="min-h-[38px] px-3 py-1.5 text-xs font-semibold text-[var(--ink-muted)] hover:text-red-600 transition-colors cursor-pointer"
                    title="Clear"
                  >
                    Clear
                  </button>
                </div>

                <div className="text-xs font-medium text-[var(--ink-muted)] tabular-nums">
                  3 Faculty Reviewers Active
                </div>
              </div>

              <div
                role="region"
                aria-label="Interactive academic review canvas"
                tabIndex={0}
                onClick={addCanvasNote}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    placeCanvasNote(50, 50);
                  }
                }}
                className="relative w-full h-72 sm:h-96 bg-[var(--bg)] border border-[var(--border)] overflow-hidden cursor-crosshair select-none focus:outline-none focus:ring-2 focus:ring-[var(--accent)]"
              >
                <div className="absolute top-[22%] left-[20%] -translate-x-1/2 -translate-y-1/2 pointer-events-none border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5 text-xs font-semibold text-[var(--ink)]">
                  Dr. Jane Cooper (Dean)
                </div>

                <div className="absolute top-[36%] right-[16%] translate-x-1/2 -translate-y-1/2 pointer-events-none border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5 text-xs font-semibold text-[var(--ink)]">
                  Prof. Jenny Wilson (Chair)
                </div>

                {canvasNotes.map((note) => (
                  <div
                    key={note.id}
                    style={{ top: `${note.y}%`, left: `${note.x}%` }}
                    className="absolute -translate-x-1/2 -translate-y-1/2 z-10 border border-[var(--accent)] bg-[var(--bg)] text-[var(--ink)] text-xs font-semibold px-3 py-2 max-w-[220px]"
                  >
                    <div className="text-[10px] uppercase tracking-wider text-[var(--accent)] mb-0.5">
                      {note.author}
                    </div>
                    <div>{note.text}</div>
                  </div>
                ))}

                <div className="absolute bottom-3 left-4 text-[11px] text-[var(--ink-muted)] pointer-events-none">
                  Click anywhere to place a peer review feedback note
                </div>
              </div>

              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pt-2 text-xs text-[var(--ink-muted)]">
                <span>
                  Faculty Curriculum Board &bull; Review course learning outcomes before semester start
                </span>
                <button
                  type="button"
                  onClick={() => openAuth("login")}
                  className="min-h-[44px] sm:min-h-[38px] bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[var(--accent-contrast)] px-5 py-2 text-xs font-semibold cursor-pointer transition-colors"
                >
                  Join Department Review
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 5. Future Products Section (#future) */}
      <section id="future" className="py-16 sm:py-24 border-b border-[var(--border)] bg-[var(--surface)]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
          <div className="max-w-3xl space-y-3">
            <h2 className="font-sans font-bold text-3xl sm:text-5xl text-[var(--ink)] tracking-[-0.03em]">
              Upcoming academic innovations
            </h2>
            <p className="text-sm sm:text-base text-[var(--ink-muted)] leading-relaxed">
              New capabilities currently in development to further empower students and educators across partner campuses.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="p-6 sm:p-8 border border-[var(--border)] bg-[var(--bg)] flex flex-col justify-between space-y-6 hover:border-[var(--accent)] transition-colors">
              <div className="space-y-4">
                <div className="inline-block px-2.5 py-1 text-[11px] font-semibold border border-[var(--border)] bg-[var(--surface)] text-[var(--ink)]">
                  Roadmap &bull; Next Release
                </div>
                <h3 className="font-sans font-bold text-xl sm:text-2xl text-[var(--ink)] tracking-tight">
                  Sovra AI Study &amp; Citation Copilot
                </h3>
                <p className="text-xs sm:text-sm text-[var(--ink-muted)] leading-relaxed">
                  Context-aware study guides, citation formatting (APA, IEEE, Harvard), and syllabus review assistants grounded strictly in your lecturer&apos;s verified materials.
                </p>
              </div>
              <ul className="text-xs text-[var(--ink-muted)] space-y-2 pt-4 border-t border-[var(--border)]">
                <li>&bull; Practice quizzes generated from lecture notes</li>
                <li>&bull; Multilingual tutoring (English, Kinyarwanda, French)</li>
                <li>&bull; Strict grounding to university course content</li>
              </ul>
            </div>

            <div className="p-6 sm:p-8 border border-[var(--border)] bg-[var(--bg)] flex flex-col justify-between space-y-6 hover:border-[var(--accent)] transition-colors">
              <div className="space-y-4">
                <div className="inline-block px-2.5 py-1 text-[11px] font-semibold border border-[var(--border)] bg-[var(--surface)] text-[var(--ink)]">
                  In Development
                </div>
                <h3 className="font-sans font-bold text-xl sm:text-2xl text-[var(--ink)] tracking-tight">
                  Cohort Discussions, Attendance &amp; Grading
                </h3>
                <p className="text-xs sm:text-sm text-[var(--ink-muted)] leading-relaxed">
                  Integrated lecture roll call with time-limited check-in codes, moderated course discussion boards, assignment submissions, and real-time campus notifications.
                </p>
              </div>
              <ul className="text-xs text-[var(--ink-muted)] space-y-2 pt-4 border-t border-[var(--border)]">
                <li>&bull; Automated check-in registry for lecture sessions</li>
                <li>&bull; Moderated cohort forum threads by course code</li>
                <li>&bull; Assignment deadlines and instant update alerts</li>
              </ul>
            </div>

            <div className="p-6 sm:p-8 border border-[var(--border)] bg-[var(--bg)] flex flex-col justify-between space-y-6 hover:border-[var(--accent)] transition-colors">
              <div className="space-y-4">
                <div className="inline-block px-2.5 py-1 text-[11px] font-semibold border border-[var(--border)] bg-[var(--surface)] text-[var(--ink)]">
                  Design Phase
                </div>
                <h3 className="font-sans font-bold text-xl sm:text-2xl text-[var(--ink)] tracking-tight">
                  Academic Export &amp; Research Exchange
                </h3>
                <p className="text-xs sm:text-sm text-[var(--ink-muted)] leading-relaxed">
                  One-click institutional PDF compendiums paired with a verified inter-university research exchange for sharing accredited datasets and peer-reviewed findings.
                </p>
              </div>
              <ul className="text-xs text-[var(--ink-muted)] space-y-2 pt-4 border-t border-[var(--border)]">
                <li>&bull; Standardized institutional PDF syllabus exports</li>
                <li>&bull; Inter-campus faculty collaboration spaces</li>
                <li>&bull; Verified institutional peer reviews</li>
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* 6. About Section: Mission & Story (#about) */}
      <section id="about" className="py-16 sm:py-24 border-b border-[var(--border)] bg-[var(--bg)]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-16">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-center">
            <div className="lg:col-span-6 space-y-6">
              <h2 className="font-sans font-bold text-3xl sm:text-5xl text-[var(--ink)] tracking-[-0.03em]">
                Academic knowledge should be organized, accessible, and effortless.
              </h2>
              <p className="text-sm sm:text-base text-[var(--ink-muted)] leading-relaxed">
                Too often, university coursework is scattered across chaotic chat groups, lost email attachments, and paper bulletin boards. Lecturers spend hours re-sending the same syllabus, while students struggle to find verified past exams or lecture slides.
              </p>
              <p className="text-sm sm:text-base text-[var(--ink-muted)] leading-relaxed">
                Sovra provides every university with a private, structured digital home where accredited curricula, lecture notes, and student cohorts come together seamlessly.
              </p>
            </div>

            <div className="lg:col-span-6">
              <div className="border border-[var(--border)] bg-[var(--surface)] p-6 sm:p-10 space-y-6">
                <div className="border-b border-[var(--border)] pb-4">
                  <h3 className="font-sans font-bold text-lg text-[var(--ink)]">
                    The Sovra Commitment
                  </h3>
                  <p className="text-xs text-[var(--ink-muted)] mt-1">
                    Built with students, lecturers, and academic deans
                  </p>
                </div>

                <div className="space-y-4 text-xs sm:text-sm text-[var(--ink-muted)] leading-relaxed">
                  <div className="flex items-start gap-3">
                    <span className="font-bold text-[var(--ink)] tabular-nums">01.</span>
                    <span>
                      <strong>Verified Sources:</strong> Every document in the vault is signed off by university faculty, eliminating outdated study materials.
                    </span>
                  </div>
                  <div className="flex items-start gap-3">
                    <span className="font-bold text-[var(--ink)] tabular-nums">02.</span>
                    <span>
                      <strong>Strict Privacy:</strong> Course records, faculty documentation, and institutional member rosters remain completely private to your school community.
                    </span>
                  </div>
                  <div className="flex items-start gap-3">
                    <span className="font-bold text-[var(--ink)] tabular-nums">03.</span>
                    <span>
                      <strong>Always Accessible:</strong> Fast, clean interface designed to work smoothly on mobile data and low-bandwidth campus WiFi.
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 border-t border-b border-[var(--border)] py-10 gap-8">
            <div>
              <div className="text-3xl sm:text-4xl font-bold tracking-tight text-[var(--ink)] tabular-nums mb-1">
                100%
              </div>
              <div className="text-xs text-[var(--ink-muted)]">Private Campus Spaces</div>
            </div>

            <div>
              <div className="text-3xl sm:text-4xl font-bold tracking-tight text-[var(--ink)] tabular-nums mb-1">
                &lt; 1 min
              </div>
              <div className="text-xs text-[var(--ink-muted)]">Course Material Updates</div>
            </div>

            <div>
              <div className="text-3xl sm:text-4xl font-bold tracking-tight text-[var(--ink)] tabular-nums mb-1">
                0
              </div>
              <div className="text-xs text-[var(--ink-muted)]">Unverified Study Notes</div>
            </div>

            <div>
              <div className="text-3xl sm:text-4xl font-bold tracking-tight text-[var(--ink)] tabular-nums mb-1">
                24/7
              </div>
              <div className="text-xs text-[var(--ink-muted)]">Campus Library Access</div>
            </div>
          </div>
        </div>
      </section>

      {/* 7. Final Invitation: Rectangular Call to Action */}
      <section className="py-16 sm:py-24 bg-[var(--surface)] border-b border-[var(--border)]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl space-y-6">
            <h3 className="font-sans font-bold text-3xl sm:text-5xl lg:text-6xl text-[var(--ink)] tracking-[-0.03em]">
              Ready to open your university&apos;s private campus hub?
            </h3>
            <p className="text-sm sm:text-base text-[var(--ink-muted)] leading-relaxed">
              Connect your students, faculty, and academic departments into a verified campus space today.
            </p>
            <div className="flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center gap-3 pt-2">
              <button
                type="button"
                onClick={onNavigateToSignUp}
                className="min-h-[44px] bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[var(--accent-contrast)] px-7 py-3 text-sm font-semibold tracking-tight transition-colors cursor-pointer"
              >
                Join Your University
              </button>
              <button
                type="button"
                onClick={() => {
                  if (onEnterWorkspace) onEnterWorkspace();
                  else openAuth("login");
                }}
                className="min-h-[44px] border border-[var(--border)] bg-[var(--bg)] text-[var(--ink)] hover:border-[var(--ink)] px-7 py-3 text-sm font-semibold transition-colors cursor-pointer"
              >
                Sign In to Existing Portal
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* 8. Footer: Minimalist Academic Layout */}
      <footer className="py-10 bg-[var(--bg)] text-xs text-[var(--ink-muted)]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-6">
          <div className="flex items-center gap-3">
            <span className="font-sans font-bold text-base tracking-[-0.03em] text-[var(--ink)]">
              SOVRA
            </span>
            <span>&bull;</span>
            <span>Academic Resource Network</span>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-6">
            <a href="#product" className="hover:text-[var(--ink)] transition-colors">Product</a>
            <a href="#features" className="hover:text-[var(--ink)] transition-colors">Features</a>
            <a href="#future" className="hover:text-[var(--ink)] transition-colors">Future Products</a>
            <a href="#about" className="hover:text-[var(--ink)] transition-colors">About</a>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-4">
            <span>&copy; {new Date().getFullYear()} Sovra Platform. All rights reserved.</span>
            <ThemeToggle />
          </div>
        </div>
      </footer>

      {/* Modal: Rectangular Search Campus Directory */}
      {showSearchModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="search-directory-title"
          onClick={() => setShowSearchModal(false)}
          className="fixed inset-0 z-50 flex items-start justify-center pt-20 sm:pt-24 bg-black/60 p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg border border-[var(--border)] bg-[var(--bg)] p-6 space-y-4"
          >
            <div className="flex items-center justify-between border-b border-[var(--border)] pb-3">
              <span id="search-directory-title" className="font-sans font-bold text-base text-[var(--ink)]">
                Search Campus Directory
              </span>
              <button
                type="button"
                onClick={() => setShowSearchModal(false)}
                aria-label="Close search dialog"
                className="min-w-[36px] min-h-[36px] border border-[var(--border)] bg-[var(--surface)] text-[var(--ink-muted)] hover:text-[var(--ink)] text-sm cursor-pointer flex items-center justify-center"
              >
                &times;
              </button>
            </div>
            <input
              type="text"
              autoFocus
              placeholder="Search by university name, code (e.g. INES), or domain..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full min-h-[44px] border border-[var(--border)] bg-[var(--surface)] text-[var(--ink)] px-3.5 py-2.5 outline-none focus:border-[var(--accent)] text-xs"
            />
            <div className="text-xs text-[var(--ink-muted)] space-y-2 pt-1">
              <span className="font-semibold text-[var(--ink)] block">
                Partner Universities {schoolsLoading ? "(Loading...)" : ""}
              </span>
              <div className="max-h-64 overflow-y-auto space-y-2">
                {searchableSchools.map((school) => (
                  <button
                    key={school.id}
                    type="button"
                    onClick={() => {
                      setShowSearchModal(false);
                      if (onEnterWorkspace) onEnterWorkspace(school.id);
                      else openAuth("login");
                    }}
                    className="w-full min-h-[44px] text-left p-3 border border-[var(--border)] bg-[var(--surface)] hover:border-[var(--accent)] cursor-pointer flex items-center justify-between gap-3 transition-colors text-xs text-[var(--ink)]"
                  >
                    <div className="min-w-0">
                      <div className="font-semibold text-[var(--ink)] truncate">{school.name}</div>
                      <div className="text-[11px] text-[var(--ink-muted)] truncate">
                        {school.code}
                        {school.domain ? ` • ${school.domain}` : ""}
                      </div>
                    </div>
                    <span className="text-[var(--accent)] font-semibold shrink-0">Enter &rarr;</span>
                  </button>
                ))}
              </div>
              {searchableSchools.length === 0 && (
                <div className="border border-[var(--border)] bg-[var(--surface)] p-3 text-xs text-[var(--ink-muted)]">
                  No matching university found. Try &ldquo;INES&rdquo;, &ldquo;ines.ac.rw&rdquo;, or &ldquo;Kigali&rdquo;.
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default LandingPage;
