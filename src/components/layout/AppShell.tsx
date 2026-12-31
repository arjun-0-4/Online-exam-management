import React, { useEffect, useRef, useState } from 'react';
import {
  Award,
  BarChart3,
  Bell,
  BookOpen,
  CalendarClock,
  CheckCircle2,
  ChevronDown,
  ClipboardList,
  GraduationCap,
  HelpCircle,
  LayoutDashboard,
  LifeBuoy,
  LogOut,
  Menu,
  PlayCircle,
  Settings,
  Tags,
  User,
  Users,
  X,
} from 'lucide-react';
import { AppPage, NotificationItem, UserSession } from '../../types/exam';

interface NavItem {
  id: AppPage;
  label: string;
  icon: typeof LayoutDashboard;
}

const ADMIN_NAV: NavItem[] = [
  { id: 'admin-dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'students', label: 'Students', icon: Users },
  { id: 'exams', label: 'Exams', icon: ClipboardList },
  { id: 'questions', label: 'Question Bank', icon: HelpCircle },
  { id: 'syllabus', label: 'Syllabus', icon: BookOpen },
  { id: 'topics', label: 'Topics', icon: Tags },
  { id: 'admin-results', label: 'Results & Reports', icon: Award },
  { id: 'admin-support', label: 'Help & Support', icon: LifeBuoy },
  { id: 'admin-settings', label: 'Settings', icon: Settings },
];

const STUDENT_NAV: NavItem[] = [
  { id: 'student-dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'available-exams', label: 'Available Exams', icon: PlayCircle },
  { id: 'results', label: 'My Results', icon: Award },
  { id: 'performance-analytics', label: 'Performance Analytics', icon: BarChart3 },
  { id: 'student-syllabus', label: 'Syllabus', icon: BookOpen },
  { id: 'student-topics', label: 'Topics', icon: Tags },
  { id: 'student-support', label: 'Help & Support', icon: LifeBuoy },
  { id: 'student-profile', label: 'Profile', icon: User },
];

interface AppShellProps {
  session: UserSession;
  activePage: AppPage;
  pageTitle: string;
  breadcrumb: string;
  notifications: NotificationItem[];
  onMarkNotificationRead: (id: string) => void;
  onMarkAllNotificationsRead: () => void;
  onNavigate: (page: AppPage) => void;
  onLogout: () => void;
  navBadges?: Partial<Record<AppPage, number>>;
  headerAction?: React.ReactNode;
  children: React.ReactNode;
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'ST';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function AppShell({
  session,
  activePage,
  pageTitle,
  breadcrumb,
  notifications,
  onMarkNotificationRead,
  onMarkAllNotificationsRead,
  onNavigate,
  onLogout,
  navBadges,
  headerAction,
  children,
}: AppShellProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);

  const notifRef = useRef<HTMLDivElement | null>(null);
  const profileRef = useRef<HTMLDivElement | null>(null);

  const navItems = session.role === 'admin' ? ADMIN_NAV : STUDENT_NAV;
  const initials = getInitials(session.name);

  const roleNotifications = notifications.filter(
    (n) => n.role === 'all' || n.role === session.role
  );
  const unreadCount = roleNotifications.filter((n) => !n.read).length;

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setNotifOpen(false);
      }
      if (
        profileRef.current &&
        !profileRef.current.contains(e.target as Node)
      ) {
        setProfileMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleNav = (id: AppPage) => {
    onNavigate(id);
    setMobileOpen(false);
    setProfileMenuOpen(false);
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
        <p className="px-3 text-[11px] font-semibold uppercase tracking-wider text-sky-200/60">
          {session.role === 'admin' ? 'Faculty Administration' : 'Student Portal'}
        </p>
      </div>

      <nav
        className="flex-1 px-3 space-y-1 overflow-y-auto pb-4"
        aria-label="Main navigation"
      >
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive =
            activePage === item.id ||
            (item.id === 'exams' &&
              (activePage === 'create-exam' ||
                activePage === 'exam-questions')) ||
            (item.id === 'results' &&
              (activePage === 'exam-history' ||
                activePage === 'completed-exams'));
          const badgeCount = navBadges?.[item.id];
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleNav(item.id)}
              aria-current={isActive ? 'page' : undefined}
              className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors cursor-pointer whitespace-nowrap ${
                isActive
                  ? 'bg-[#1D4ED8] text-white shadow-sm'
                  : 'text-slate-200/85 hover:bg-white/10 hover:text-white'
              }`}
            >
              <span className="flex items-center gap-3 min-w-0">
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </span>
              {typeof badgeCount === 'number' && badgeCount > 0 ? (
                <span
                  className={`px-2 py-0.5 text-[11px] font-semibold rounded-full tabular-nums shrink-0 ${
                    isActive
                      ? 'bg-white/20 text-white'
                      : 'bg-white/10 text-sky-200'
                  }`}
                >
                  {badgeCount}
                </span>
              ) : null}
            </button>
          );
        })}

        {/* Student secondary shortcut to upcoming exam reminders */}
        {session.role === 'student' ? (
          <div className="pt-3 mt-3 border-t border-white/10 space-y-1">
            <p className="px-3 pb-1 text-[11px] font-semibold uppercase tracking-wider text-sky-200/50">
              Schedule
            </p>
            <button
              type="button"
              onClick={() => handleNav('upcoming-exams')}
              aria-current={activePage === 'upcoming-exams' ? 'page' : undefined}
              className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                activePage === 'upcoming-exams'
                  ? 'bg-[#1D4ED8] text-white'
                  : 'text-slate-300/85 hover:bg-white/10 hover:text-white'
              }`}
            >
              <span className="flex items-center gap-3 min-w-0">
                <CalendarClock className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">Upcoming &amp; Reminders</span>
              </span>
              {(navBadges?.['upcoming-exams'] ?? 0) > 0 ? (
                <span className="px-1.5 py-0.5 text-[10px] font-semibold rounded-full bg-white/10 text-sky-200 tabular-nums">
                  {navBadges?.['upcoming-exams']}
                </span>
              ) : null}
            </button>
            <button
              type="button"
              onClick={() => handleNav('completed-exams')}
              aria-current={
                activePage === 'completed-exams' ? 'page' : undefined
              }
              className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                activePage === 'completed-exams'
                  ? 'bg-[#1D4ED8] text-white'
                  : 'text-slate-300/85 hover:bg-white/10 hover:text-white'
              }`}
            >
              <span className="flex items-center gap-3 min-w-0">
                <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">Completed Exams</span>
              </span>
            </button>
          </div>
        ) : null}
      </nav>

      <div className="px-4 py-4 border-t border-white/10 space-y-3 shrink-0">
        <button
          type="button"
          onClick={() =>
            handleNav(
              session.role === 'admin' ? 'admin-profile' : 'student-profile'
            )
          }
          className="w-full text-left px-2.5 py-2.5 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 flex items-center gap-3 transition-colors cursor-pointer"
        >
          <div className="relative w-9 h-9 rounded-full overflow-hidden bg-[#1A4070] border border-white/15 shrink-0 flex items-center justify-center text-xs font-bold font-display text-white">
            <span>{initials}</span>
            <img
              src={session.avatarUrl}
              alt={session.name}
              referrerPolicy="no-referrer"
              className="absolute inset-0 w-full h-full object-cover"
              onError={(e) => {
                (e.currentTarget as HTMLImageElement).style.display = 'none';
              }}
            />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold text-white truncate">
              {session.name}
            </p>
            <p className="text-xs text-sky-200/80 truncate">
              {session.role === 'admin'
                ? session.title ?? 'Exam Controller'
                : `${session.year ?? 'II Year'} · AI & DS`}
            </p>
          </div>
        </button>

        <button
          type="button"
          onClick={onLogout}
          className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg text-sm font-medium text-slate-200 hover:text-white hover:bg-white/10 transition-colors cursor-pointer whitespace-nowrap"
        >
          <LogOut className="w-4 h-4 shrink-0" />
          <span>Logout</span>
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

          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            {headerAction ? headerAction : null}

            {/* Notification Bell Dropdown */}
            <div className="relative" ref={notifRef}>
              <button
                type="button"
                onClick={() => {
                  setNotifOpen((p) => !p);
                  setProfileMenuOpen(false);
                }}
                aria-label="Notifications"
                aria-expanded={notifOpen}
                className="relative p-2 rounded-lg text-slate-600 hover:bg-[#F1F5FA] hover:text-[#0B1F3A] transition-colors cursor-pointer"
              >
                <Bell className="w-5 h-5" />
                {unreadCount > 0 ? (
                  <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-[#2563EB] ring-2 ring-white" />
                ) : null}
              </button>

              {notifOpen ? (
                <div className="absolute right-0 mt-2 w-80 max-w-[90vw] bg-white rounded-xl border border-[#E2E8F2] shadow-xl z-40 overflow-hidden animate-modal-enter">
                  <div className="px-4 py-3 border-b border-[#EEF2F7] flex items-center justify-between gap-2">
                    <span className="text-sm font-semibold font-display text-[#0B1F3A]">
                      Notifications ({unreadCount})
                    </span>
                    {unreadCount > 0 ? (
                      <button
                        type="button"
                        onClick={onMarkAllNotificationsRead}
                        className="text-xs font-medium text-[#1D4ED8] hover:text-[#0B1F3A] cursor-pointer"
                      >
                        Mark all read
                      </button>
                    ) : null}
                  </div>
                  <div className="max-h-80 overflow-y-auto divide-y divide-[#EEF2F7]">
                    {roleNotifications.length === 0 ? (
                      <p className="py-8 text-center text-xs text-slate-500">
                        No notifications right now.
                      </p>
                    ) : (
                      roleNotifications.map((n) => (
                        <button
                          key={n.id}
                          type="button"
                          onClick={() => {
                            onMarkNotificationRead(n.id);
                            setNotifOpen(false);
                            if (n.targetPage) onNavigate(n.targetPage);
                          }}
                          className={`w-full text-left px-4 py-3 hover:bg-[#F8FAFD] transition-colors cursor-pointer ${
                            n.read ? 'bg-white' : 'bg-[#E8F1FC]/40'
                          }`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <p className="text-xs font-semibold text-[#0B1F3A]">
                              {n.title}
                            </p>
                            <span className="text-[10px] text-slate-400 whitespace-nowrap shrink-0">
                              {n.timestamp}
                            </span>
                          </div>
                          <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">
                            {n.message}
                          </p>
                        </button>
                      ))
                    )}
                  </div>
                </div>
              ) : null}
            </div>

            {/* Profile Menu Dropdown */}
            <div className="relative" ref={profileRef}>
              <button
                type="button"
                onClick={() => {
                  setProfileMenuOpen((p) => !p);
                  setNotifOpen(false);
                }}
                aria-expanded={profileMenuOpen}
                className="flex items-center gap-2 pl-1.5 pr-2.5 py-1 rounded-lg border border-[#E2E8F2] hover:bg-[#F8FAFD] transition-colors cursor-pointer"
              >
                <div className="relative w-7 h-7 rounded-full overflow-hidden bg-[#0B1F3A] text-white text-[11px] font-bold flex items-center justify-center shrink-0">
                  <span>{initials}</span>
                  <img
                    src={session.avatarUrl}
                    alt={session.name}
                    referrerPolicy="no-referrer"
                    className="absolute inset-0 w-full h-full object-cover"
                    onError={(e) => {
                      (e.currentTarget as HTMLImageElement).style.display =
                        'none';
                    }}
                  />
                </div>
                <span className="hidden md:block text-xs font-semibold text-[#0B1F3A] max-w-[120px] truncate">
                  {session.name}
                </span>
                <ChevronDown className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              </button>

              {profileMenuOpen ? (
                <div className="absolute right-0 mt-2 w-56 bg-white rounded-xl border border-[#E2E8F2] shadow-xl z-40 overflow-hidden animate-modal-enter">
                  <div className="px-4 py-3 border-b border-[#EEF2F7]">
                    <p className="text-sm font-semibold text-[#0B1F3A] truncate">
                      {session.name}
                    </p>
                    <p className="text-xs text-slate-500 truncate">
                      {session.email}
                    </p>
                  </div>
                  <div className="p-1.5 space-y-0.5">
                    <button
                      type="button"
                      onClick={() =>
                        handleNav(
                          session.role === 'admin'
                            ? 'admin-profile'
                            : 'student-profile'
                        )
                      }
                      className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-medium text-slate-700 hover:bg-[#F1F5FA] hover:text-[#0B1F3A] rounded-lg cursor-pointer"
                    >
                      <User className="w-3.5 h-3.5" />
                      <span>My Profile</span>
                    </button>
                    {session.role === 'admin' ? (
                      <button
                        type="button"
                        onClick={() => handleNav('admin-settings')}
                        className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-medium text-slate-700 hover:bg-[#F1F5FA] hover:text-[#0B1F3A] rounded-lg cursor-pointer"
                      >
                        <Settings className="w-3.5 h-3.5" />
                        <span>Settings</span>
                      </button>
                    ) : null}
                    <button
                      type="button"
                      onClick={() =>
                        handleNav(
                          session.role === 'admin'
                            ? 'admin-support'
                            : 'student-support'
                        )
                      }
                      className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-medium text-slate-700 hover:bg-[#F1F5FA] hover:text-[#0B1F3A] rounded-lg cursor-pointer"
                    >
                      <LifeBuoy className="w-3.5 h-3.5" />
                      <span>Help &amp; Support</span>
                    </button>
                    <div className="my-1 border-t border-[#EEF2F7]" />
                    <button
                      type="button"
                      onClick={() => {
                        setProfileMenuOpen(false);
                        onLogout();
                      }}
                      className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-medium text-red-600 hover:bg-red-50 rounded-lg cursor-pointer"
                    >
                      <LogOut className="w-3.5 h-3.5" />
                      <span>Logout</span>
                    </button>
                  </div>
                </div>
              ) : null}
            </div>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1320px] w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
