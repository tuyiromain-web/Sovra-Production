/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from "react";
import { PanelLeftOpen } from "lucide-react";
import { useWorkspace } from "./WorkspaceContext";
import { WorkspaceTab } from "./workspaceTypes";
import { WorkspaceSidebar } from "./WorkspaceSidebar";
import { UserAvatarMenu } from "./UserAvatarMenu";
import { OverviewView } from "./OverviewView";
import { ProgramsMatrixView } from "./ProgramsMatrixView";
import { FacultyDocsLedger } from "./FacultyDocsLedger";
import { ResourceVaultView } from "./ResourceVaultView";
import { StudentsRolesView } from "./StudentsRolesView";
import { SettingsView } from "./SettingsView";
import { DocumentReaderDrawer } from "./DocumentReaderDrawer";
import { PublishDocumentModal } from "./PublishDocumentModal";
import { WorkspaceSkeletons } from "./WorkspaceSkeletons";
import { ConfirmDialog } from "../ui/ConfirmDialog";

export const WorkspaceShell: React.FC = () => {
  const {
    activeTab,
    setActiveTab,
    isSchoolSwitching,
    isLoading,
    errorMessage,
    confirmDialogState,
    resolveConfirmation,
  } = useWorkspace();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(true);

  const mobileTabs: Array<{ id: WorkspaceTab; label: string }> = [
    { id: "overview", label: "Overview" },
    { id: "programs", label: "Courses" },
    { id: "documents", label: "Docs" },
    { id: "vault", label: "Vault" },
    { id: "students", label: "Members" },
    { id: "settings", label: "Settings" },
  ];

  const renderActiveView = () => {
    if (isSchoolSwitching || isLoading) {
      return <WorkspaceSkeletons />;
    }
    switch (activeTab) {
      case "overview":
        return <OverviewView />;
      case "programs":
        return <ProgramsMatrixView />;
      case "documents":
        return <FacultyDocsLedger />;
      case "vault":
        return <ResourceVaultView />;
      case "students":
        return <StudentsRolesView />;
      case "settings":
        return <SettingsView />;
      default:
        return <OverviewView />;
    }
  };

  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--ink)] font-sans antialiased flex flex-col lg:flex-row transition-colors duration-150">
      {/* Mobile Header Bar */}
      <div className="lg:hidden sticky top-0 z-30 flex items-center justify-between gap-3 px-4 py-3 border-b border-[var(--border)] bg-[var(--surface)]/95 backdrop-blur-md">
        <div className="min-w-0">
          <span className="font-sans text-lg font-bold tracking-[-0.03em] text-[var(--ink)]">
            SOVRA
          </span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <UserAvatarMenu />
          <button
            type="button"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            aria-expanded={mobileMenuOpen}
            aria-label="Toggle navigation menu"
            className="min-h-[44px] border border-[var(--border)] bg-[var(--bg)] px-3.5 py-2 text-xs font-semibold text-[var(--ink)] cursor-pointer"
          >
            {mobileMenuOpen ? "Close" : "Menu"}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="lg:hidden border-b border-[var(--border)] bg-[var(--bg)]">
          <WorkspaceSidebar
            embeddedMobile
            onItemSelect={() => setMobileMenuOpen(false)}
          />
        </div>
      )}

      {/* Desktop Persistent Sidebar (Toggleable) */}
      {sidebarOpen && (
        <div className="hidden lg:block shrink-0">
          <WorkspaceSidebar onToggleSidebar={() => setSidebarOpen(false)} />
        </div>
      )}

      {/* Main Content Area */}
      <main className="flex-1 min-w-0 p-4 sm:p-8 lg:p-10 pb-24 lg:pb-12 overflow-y-auto">
        <div className="max-w-6xl mx-auto space-y-6">
          {/* Desktop Top Utility Bar: Sidebar Show Toggle + User Avatar Dropdown */}
          <div className="hidden lg:flex items-center justify-between gap-4">
            <div>
              {!sidebarOpen && (
                <button
                  type="button"
                  onClick={() => setSidebarOpen(true)}
                  aria-label="Show sidebar"
                  className="inline-flex items-center gap-2 border border-[var(--border)] bg-[var(--surface)] hover:border-[var(--ink)] px-3 py-2 text-xs font-semibold text-[var(--ink)] transition-colors cursor-pointer"
                >
                  <PanelLeftOpen className="w-4 h-4" />
                  <span>Show Sidebar</span>
                </button>
              )}
            </div>

            <UserAvatarMenu />
          </div>

          {errorMessage && (
            <div
              role="alert"
              className="border border-red-600/40 bg-[var(--surface)] px-4 py-3 text-xs text-red-600 dark:text-red-400"
            >
              {errorMessage}
            </div>
          )}

          {/* Active Tab View */}
          {renderActiveView()}
        </div>
      </main>

      {/* Slide-over Document Reader Drawer */}
      <DocumentReaderDrawer />

      {/* Publish Document Modal */}
      <PublishDocumentModal />

      {/* Global Confirmation Dialog */}
      <ConfirmDialog
        open={Boolean(confirmDialogState?.open)}
        title={confirmDialogState?.title || ""}
        message={confirmDialogState?.message || ""}
        confirmLabel={confirmDialogState?.confirmLabel}
        cancelLabel={confirmDialogState?.cancelLabel}
        variant={confirmDialogState?.variant}
        onConfirm={() => resolveConfirmation(true)}
        onCancel={() => resolveConfirmation(false)}
      />

      {/* Mobile & Tablet Sticky Bottom Navigation Bar */}
      <nav
        aria-label="Quick workspace navigation"
        className="lg:hidden fixed bottom-0 inset-x-0 z-30 border-t border-[var(--border)] bg-[var(--bg)]/95 backdrop-blur-md grid grid-cols-6"
      >
        {mobileTabs.map((tab) => {
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                setActiveTab(tab.id);
                setMobileMenuOpen(false);
              }}
              className={`min-h-[48px] flex flex-col items-center justify-center px-1 py-2 text-[10px] sm:text-[11px] font-medium transition-colors cursor-pointer border-t-2 ${
                isActive
                  ? "border-[var(--accent)] text-[var(--accent)] font-semibold bg-[var(--surface)]"
                  : "border-transparent text-[var(--ink-muted)] hover:text-[var(--ink)]"
              }`}
            >
              <span className="truncate">{tab.label}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
};
