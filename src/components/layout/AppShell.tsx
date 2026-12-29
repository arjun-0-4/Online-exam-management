import React, { useState } from 'react';
import {
  Award,
  BookOpen,
  ClipboardList,
  GraduationCap,
  HelpCircle,
  History,
  LayoutDashboard,
  LogOut,
  Menu,
  Users,
  X,
} from 'lucide-react';
import { AppPage, UserSession } from '../../types/exam';

interface NavItem {
  id: AppPage;
  label: string;
  icon: typeof LayoutDashboard;
}

const ADMIN_NAV: NavItem[] = [
  { id: 'admin-dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'students', label: 'Student Management', icon: Users },
  { id: 'exams', label: 'Exam Management', icon: ClipboardList },
  { id: 'questions', label: 'Question Bank', icon: HelpCircle },
];

const STUDENT_NAV: NavItem[] = [
  { id: 'student-dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'results', label: 'Results', icon: Award },
  { id: 'exam-history', label: 'Exam History', icon: History },
];

interface AppShellProps {
  session: UserSession;
  activePage: AppPage;
  pageTitle: string;
  breadcrumb: string;
  onNavigate: (page: AppPage) => void;
  onLogout: () => void;
  headerAction?: React.ReactNode;
  children: React.ReactNode;
}

export function AppShell({
  session,
  activePage,
  pageTitle,
  breadcrumb,
  onNavigate,
  onLogout,
  headerAction,
  children,
}: AppShellProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const navItems = session.role === 'admin' ? ADMIN_NAV : STUDENT_NAV;

  const handleNav = (id: AppPage) => {
    onNavigate(id);
    setMobileOpen(false);
  };

  const renderSidebarContent = () => (
    <div className="flex flex-col h-full bg-[#0B1F3A] text-white">
      <div className="flex items-center justify-between gap-3 px-5 h-16 border-b border-white/10 shrink-0">
        <button
          type="button"
          onClick={() => handleNav(navItems[0].id)}
          className="flex items-center gap-2.5 text-left cursor-pointer min-w-0"
        >
          <span className="w-8 h-8 rounded-lg bg-[#2563EB] flex items-center justify-center shrink-0">
            <GraduationCap className="w-4.5 h-4.5 text-white" />
          </span>
          <span className="font-display font-bold text-base tracking-tight text-white whitespace-nowrap truncate">
            Online Exam Portal
          </span>
        </button>
        <button
          type="button"
          onClick={() => setMobileOpen(false)}
          aria-label="Close navigation"
          className="lg:hidden p-1.5 text-slate-300 hover:text-white rounded-md cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <div className="px-4 pt-5 pb-2">
        <p className="px-3 text-xs font-medium text-sky-200/70">
          {session.role === 'admin' ? 'Faculty Administration' : 'Student Portal'}
        </p>
      </div>

      <nav className="flex-1 px-3 space-y-1 overflow-y-auto" aria-label="Main navigation">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = activePage === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleNav(item.id)}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors cursor-pointer whitespace-nowrap ${
                isActive
                  ? 'bg-[#1D4ED8] text-white'
                  : 'text-slate-200/85 hover:bg-white/10 hover:text-white'
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span className="truncate">{item.label}</span>
            </button>
          );
        })}
      </nav>

      <div className="px-4 py-4 border-t border-white/10 space-y-3 shrink-0">
        <div className="px-2 py-2 rounded-lg bg-white/5 flex items-center gap-3">
          <div className="relative w-9 h-9 rounded-full overflow-hidden bg-[#1A4070] shrink-0">
            <img
              src={session.avatarUrl}
              alt={session.name}
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
              onError={(e) => {
                (e.currentTarget as HTMLImageElement).style.display = 'none';
              }}
            />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold text-white truncate">
              {session.name}
            </p>
            <p className="text-xs text-sky-200/75 truncate">
              {session.role === 'admin' ? 'Exam Controller' : session.year}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onLogout}
          className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg text-sm font-medium text-slate-200 hover:text-white hover:bg-white/10 transition-colors cursor-pointer whitespace-nowrap"
        >
          <LogOut className="w-4 h-4 shrink-0" />
          <span>Sign Out</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[#F4F7FB]">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 sticky top-0 h-screen">
        {renderSidebarContent()}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen ? (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-[#081529]/50"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative w-64 max-w-[82vw] h-full shadow-2xl">
            {renderSidebarContent()}
          </aside>
        </div>
      ) : null}

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-30 h-16 bg-white border-b border-[#E2E8F2] px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden p-2 -ml-2 rounded-lg text-slate-600 hover:bg-slate-100 hover:text-[#0B1F3A] cursor-pointer shrink-0"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <p className="text-xs text-slate-500 truncate hidden sm:block">
                {breadcrumb}
              </p>
              <h1 className="text-base sm:text-lg font-semibold font-display text-[#0B1F3A] truncate">
                {pageTitle}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            {headerAction ? (
              headerAction
            ) : (
              <div className="hidden sm:flex items-center gap-2 text-xs text-slate-500 whitespace-nowrap">
                <BookOpen className="w-4 h-4 text-[#2563EB]" />
                <span>Database Systems · AI &amp; DS</span>
              </div>
            )}
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1320px] w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
