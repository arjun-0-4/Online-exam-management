import React, { useState } from 'react';
import {
  ArrowRight,
  Eye,
  EyeOff,
  GraduationCap,
  ShieldCheck,
  UserCheck,
} from 'lucide-react';
import { ASSETS, CURRENT_ADMIN, CURRENT_STUDENT } from '../data/mockData';
import { UserRole } from '../types/exam';
import { Modal } from '../components/common/Modal';

interface LoginPageProps {
  onLogin: (role: UserRole, email: string) => void;
}

export function LoginPage({ onLogin }: LoginPageProps) {
  const [role, setRole] = useState<UserRole>('student');
  const [email, setEmail] = useState(CURRENT_STUDENT.email);
  const [password, setPassword] = useState('demo@2026');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [error, setError] = useState('');

  const [forgotOpen, setForgotOpen] = useState(false);
  const [resetEmail, setResetEmail] = useState('');
  const [resetSent, setResetSent] = useState(false);

  const handleRoleSwitch = (nextRole: UserRole) => {
    setRole(nextRole);
    setError('');
    setEmail(
      nextRole === 'student' ? CURRENT_STUDENT.email : CURRENT_ADMIN.email
    );
    setPassword('demo@2026');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !email.includes('@')) {
      setError('Please enter a valid institutional email address.');
      return;
    }
    if (password.trim().length < 4) {
      setError('Password must be at least 4 characters long.');
      return;
    }
    setError('');
    onLogin(role, email.trim());
  };

  const handleResetSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!resetEmail.trim() || !resetEmail.includes('@')) return;
    setResetSent(true);
  };

  return (
    <div className="min-h-screen grid lg:grid-cols-12 bg-white">
      {/* Left Split: Deep Navy Branding & Examination Illustration */}
      <div className="relative hidden lg:flex lg:col-span-6 xl:col-span-7 bg-[#0B1F3A] text-white flex-col justify-between p-10 xl:p-14 overflow-hidden">
        <div
          className="absolute inset-0 opacity-20 pointer-events-none"
          style={{
            backgroundImage:
              'radial-gradient(circle at 20% 20%, #2563EB 0%, transparent 45%), radial-gradient(circle at 80% 80%, #38BDF8 0%, transparent 40%)',
          }}
        />

        <div className="relative z-10 flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-[#2563EB] flex items-center justify-center shrink-0">
            <GraduationCap className="w-5 h-5 text-white" />
          </div>
          <span className="font-display font-bold text-lg tracking-tight text-white">
            Online Examination System
          </span>
        </div>

        <div className="relative z-10 flex flex-col items-center my-auto py-8">
          <div className="w-full max-w-md rounded-2xl overflow-hidden border border-white/10 shadow-2xl bg-[#081529]">
            <img
              src={ASSETS.loginIllustration}
              alt="Digital examination and database systems illustration"
              referrerPolicy="no-referrer"
              className="w-full aspect-[4/3] object-cover object-center"
              onError={(e) => {
                (e.currentTarget as HTMLImageElement).style.display = 'none';
              }}
            />
          </div>

          <div className="mt-8 text-center max-w-lg">
            <h1 className="font-display text-3xl xl:text-4xl font-bold tracking-tight text-white leading-tight [text-wrap:balance]">
              Structured Digital Assessment for College Exams
            </h1>
            <p className="mt-3 text-sm xl:text-base text-sky-100/80 leading-relaxed">
              Manage question banks, conduct timed multiple-choice examinations,
              and review automated performance analytics for Database Systems.
            </p>
          </div>
        </div>

        <div className="relative z-10 flex flex-wrap items-center justify-between gap-4 text-xs text-sky-200/75 border-t border-white/10 pt-5">
          <span>Department of Artificial Intelligence and Data Science</span>
          <span>II Year · Database Systems · Demo Portal</span>
        </div>
      </div>

      {/* Right Split: Login Form */}
      <div className="lg:col-span-6 xl:col-span-5 flex flex-col justify-center px-6 py-10 sm:px-12 lg:px-14 bg-white">
        <div className="w-full max-w-md mx-auto">
          {/* Mobile Brand Header */}
          <div className="flex lg:hidden items-center gap-2.5 mb-8">
            <div className="w-9 h-9 rounded-lg bg-[#0B1F3A] flex items-center justify-center shrink-0">
              <GraduationCap className="w-5 h-5 text-white" />
            </div>
            <span className="font-display font-bold text-lg text-[#0B1F3A]">
              Online Examination System
            </span>
          </div>

          <div>
            <p className="text-sm font-medium text-[#2563EB]">
              Academic Assessment Portal
            </p>
            <h2 className="mt-1.5 text-2xl sm:text-3xl font-bold font-display text-[#0B1F3A] tracking-tight">
              Sign in to your account
            </h2>
            <p className="mt-2 text-sm text-slate-500">
              Select your portal role below to continue to the dashboard.
            </p>
          </div>

          {/* Role Selection Segmented Control */}
          <div
            className="mt-7 grid grid-cols-2 gap-1 p-1 bg-[#F1F5FA] rounded-lg border border-[#E2E8F2]"
            role="tablist"
            aria-label="Login role selection"
          >
            <button
              type="button"
              role="tab"
              aria-selected={role === 'student'}
              onClick={() => handleRoleSwitch('student')}
              className={`flex items-center justify-center gap-2 py-2.5 px-3 text-sm font-medium rounded-md transition-all cursor-pointer whitespace-nowrap ${
                role === 'student'
                  ? 'bg-white text-[#0B1F3A] shadow-sm'
                  : 'text-slate-600 hover:text-[#0B1F3A]'
              }`}
            >
              <UserCheck className="w-4 h-4 shrink-0" />
              <span>Student</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={role === 'admin'}
              onClick={() => handleRoleSwitch('admin')}
              className={`flex items-center justify-center gap-2 py-2.5 px-3 text-sm font-medium rounded-md transition-all cursor-pointer whitespace-nowrap ${
                role === 'admin'
                  ? 'bg-white text-[#0B1F3A] shadow-sm'
                  : 'text-slate-600 hover:text-[#0B1F3A]'
              }`}
            >
              <ShieldCheck className="w-4 h-4 shrink-0" />
              <span>Admin</span>
            </button>
          </div>

          <form onSubmit={handleSubmit} className="mt-6 space-y-5" noValidate>
            <div>
              <label
                htmlFor="login-email"
                className="block text-sm font-medium text-[#0B1F3A] mb-1.5"
              >
                Email address
              </label>
              <input
                id="login-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder={
                  role === 'student'
                    ? 'arjun.e@college.edu'
                    : 'karthik.raman@college.edu'
                }
                autoComplete="email"
                className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#CBD5E1] rounded-lg text-[#0B1F3A] placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#2563EB]/25 focus:border-[#2563EB] transition-colors"
              />
            </div>

            <div>
              <label
                htmlFor="login-password"
                className="block text-sm font-medium text-[#0B1F3A] mb-1.5"
              >
                Password
              </label>
              <div className="relative">
                <input
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  autoComplete="current-password"
                  className="w-full pl-3.5 pr-10 py-2.5 text-sm bg-white border border-[#CBD5E1] rounded-lg text-[#0B1F3A] placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#2563EB]/25 focus:border-[#2563EB] transition-colors"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-[#0B1F3A] cursor-pointer"
                >
                  {showPassword ? (
                    <EyeOff className="w-4 h-4" />
                  ) : (
                    <Eye className="w-4 h-4" />
                  )}
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between gap-4">
              <label className="inline-flex items-center gap-2 text-sm text-slate-600 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="w-4 h-4 rounded border-slate-300 text-[#1D4ED8] focus:ring-[#2563EB]"
                />
                <span>Remember me</span>
              </label>
              <button
                type="button"
                onClick={() => {
                  setResetEmail(email);
                  setResetSent(false);
                  setForgotOpen(true);
                }}
                className="text-sm font-medium text-[#1D4ED8] hover:text-[#0B1F3A] transition-colors cursor-pointer whitespace-nowrap"
              >
                Forgot password?
              </button>
            </div>

            {error ? (
              <p className="text-sm text-red-600 bg-red-50 border border-red-200 rounded-lg px-3.5 py-2.5">
                {error}
              </p>
            ) : null}

            <button
              type="submit"
              className="w-full flex items-center justify-center gap-2 py-2.5 px-4 bg-[#0B1F3A] hover:bg-[#1A4070] text-white text-sm font-semibold rounded-lg transition-colors cursor-pointer shadow-sm"
            >
              <span>
                Sign in as {role === 'student' ? 'Student' : 'Admin'}
              </span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>

          <div className="mt-8 pt-6 border-t border-[#E2E8F2] text-xs text-slate-500 space-y-1.5">
            <p className="font-medium text-slate-700">
              Demo Credentials Pre-filled
            </p>
            <p>
              {role === 'student'
                ? `${CURRENT_STUDENT.name} (${CURRENT_STUDENT.id}) · ${CURRENT_STUDENT.year} · AI & DS`
                : `${CURRENT_ADMIN.name} · Exam Controller · AI & DS`}
            </p>
            <p className="text-slate-400">
              Frontend demonstration mode using local sample data.
            </p>
          </div>
        </div>
      </div>

      {/* Forgot Password Modal */}
      <Modal
        open={forgotOpen}
        onClose={() => setForgotOpen(false)}
        title="Reset your password"
        description="Enter your institutional email address to simulate a password reset request."
        size="sm"
      >
        {resetSent ? (
          <div className="space-y-4">
            <p className="text-sm text-slate-600 leading-relaxed">
              A demo password reset link has been prepared for{' '}
              <span className="font-medium text-[#0B1F3A]">{resetEmail}</span>.
              In this frontend preview, no external email is sent.
            </p>
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => setForgotOpen(false)}
                className="px-4 py-2 text-sm font-medium text-white bg-[#0B1F3A] hover:bg-[#1A4070] rounded-lg cursor-pointer"
              >
                Back to Sign In
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleResetSubmit} className="space-y-4">
            <div>
              <label
                htmlFor="reset-email"
                className="block text-sm font-medium text-[#0B1F3A] mb-1.5"
              >
                Institutional email
              </label>
              <input
                id="reset-email"
                type="email"
                required
                value={resetEmail}
                onChange={(e) => setResetEmail(e.target.value)}
                placeholder="name@college.edu"
                className="w-full px-3.5 py-2.5 text-sm border border-[#CBD5E1] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#2563EB]/25 focus:border-[#2563EB]"
              />
            </div>
            <div className="flex justify-end gap-3 pt-1">
              <button
                type="button"
                onClick={() => setForgotOpen(false)}
                className="px-4 py-2 text-sm font-medium text-slate-700 border border-[#E2E8F2] rounded-lg hover:bg-slate-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 text-sm font-medium text-white bg-[#0B1F3A] hover:bg-[#1A4070] rounded-lg cursor-pointer"
              >
                Send Reset Link
              </button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
}
