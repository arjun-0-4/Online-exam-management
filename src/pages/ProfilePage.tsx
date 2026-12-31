import React, { useState } from 'react';
import { CheckCircle2, Mail, Save, ShieldCheck, UserCheck } from 'lucide-react';
import { ProfileEditableDetails, UserSession } from '../types/exam';
import { DEPARTMENTS } from '../data/mockData';

interface ProfilePageProps {
  session: UserSession;
  onSaveProfile: (details: ProfileEditableDetails) => void;
}

const YEARS = ['I Year', 'II Year', 'III Year', 'IV Year'] as const;
const SEMESTERS = [
  'Semester I',
  'Semester II',
  'Semester III',
  'Semester IV',
  'Semester V',
  'Semester VI',
  'Semester VII',
  'Semester VIII',
] as const;

export function ProfilePage({ session, onSaveProfile }: ProfilePageProps) {
  const isAdmin = session.role === 'admin';

  const [name, setName] = useState(session.name);
  const [email, setEmail] = useState(session.email);
  const [department, setDepartment] = useState(session.department);
  const [year, setYear] = useState(session.year ?? 'II Year');
  const [semester, setSemester] = useState(session.semester ?? 'Semester IV');
  const [title, setTitle] = useState(session.title ?? 'Exam Controller');
  const [error, setError] = useState('');
  const [savedNotice, setSavedNotice] = useState(false);

  const initials = session.name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0] ?? '')
    .join('')
    .toUpperCase();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError('Full name is required.');
      return;
    }
    if (!email.trim() || !email.includes('@')) {
      setError('Please enter a valid institutional email address.');
      return;
    }
    setError('');
    onSaveProfile({
      name: name.trim(),
      email: email.trim(),
      department,
      year: isAdmin ? undefined : year,
      semester: isAdmin ? undefined : semester,
      title: isAdmin ? title.trim() || 'Exam Controller' : undefined,
    });
    setSavedNotice(true);
    window.setTimeout(() => setSavedNotice(false), 3000);
  };

  return (
    <div className="space-y-6 max-w-3xl">
      {/* Identity Card */}
      <section className="bg-[#0B1F3A] text-white rounded-2xl p-6 flex flex-col sm:flex-row sm:items-center gap-5">
        <div className="relative w-18 h-18 rounded-2xl overflow-hidden bg-[#1A4070] border-2 border-white/20 flex items-center justify-center text-xl font-bold font-display shrink-0">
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
        <div className="space-y-1.5 min-w-0">
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md bg-white/10 border border-white/15 text-xs font-medium text-sky-100">
            {isAdmin ? (
              <ShieldCheck className="w-3.5 h-3.5 text-sky-300" />
            ) : (
              <UserCheck className="w-3.5 h-3.5 text-sky-300" />
            )}
            {isAdmin ? 'Faculty / Admin Account' : 'Student Account'}
          </span>
          <h2 className="text-2xl font-bold font-display text-white truncate">
            {session.name}
          </h2>
          <p className="text-sm text-sky-100/80 flex flex-wrap items-center gap-2">
            <span className="font-mono text-white">{session.id}</span>
            <span>·</span>
            <span className="inline-flex items-center gap-1">
              <Mail className="w-3.5 h-3.5" />
              {session.email}
            </span>
          </p>
        </div>
      </section>

      {/* Edit Form */}
      <section className="bg-white rounded-xl border border-[#E2E8F2] p-6 space-y-5">
        <div className="border-b border-[#EEF2F7] pb-3">
          <h3 className="text-base font-semibold font-display text-[#0B1F3A]">
            Edit Profile Details
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Changes are saved in browser localStorage and reflected across your
            session immediately.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-[#0B1F3A] mb-1">
                {isAdmin ? 'Faculty ID' : 'Student ID'}
              </label>
              <input
                type="text"
                disabled
                value={session.id}
                className="w-full px-3.5 py-2 text-sm font-mono border border-[#E2E8F2] rounded-lg bg-slate-50 text-slate-500"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-[#0B1F3A] mb-1">
                Full Name <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full px-3.5 py-2 text-sm border border-[#CBD5E1] rounded-lg focus:outline-none focus:border-[#2563EB]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-[#0B1F3A] mb-1">
                Institutional Email <span className="text-red-500">*</span>
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-3.5 py-2 text-sm border border-[#CBD5E1] rounded-lg focus:outline-none focus:border-[#2563EB]"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-[#0B1F3A] mb-1">
                Department
              </label>
              <select
                value={department}
                onChange={(e) => setDepartment(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-[#CBD5E1] rounded-lg bg-white focus:outline-none focus:border-[#2563EB]"
              >
                {DEPARTMENTS.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {isAdmin ? (
            <div>
              <label className="block text-sm font-medium text-[#0B1F3A] mb-1">
                Role / Designation
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Exam Controller"
                className="w-full px-3.5 py-2 text-sm border border-[#CBD5E1] rounded-lg focus:outline-none focus:border-[#2563EB]"
              />
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-[#0B1F3A] mb-1">
                  Academic Year
                </label>
                <select
                  value={year}
                  onChange={(e) => setYear(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-[#CBD5E1] rounded-lg bg-white focus:outline-none focus:border-[#2563EB]"
                >
                  {YEARS.map((y) => (
                    <option key={y} value={y}>
                      {y}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-[#0B1F3A] mb-1">
                  Semester
                </label>
                <select
                  value={semester}
                  onChange={(e) => setSemester(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-[#CBD5E1] rounded-lg bg-white focus:outline-none focus:border-[#2563EB]"
                >
                  {SEMESTERS.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          )}

          {error ? (
            <p className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
              {error}
            </p>
          ) : null}

          {savedNotice ? (
            <p className="inline-flex items-center gap-2 text-sm text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-lg px-3 py-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              Profile updated successfully.
            </p>
          ) : null}

          <div className="flex justify-end pt-3 border-t border-[#EEF2F7]">
            <button
              type="submit"
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#0B1F3A] hover:bg-[#1A4070] text-white text-sm font-semibold rounded-lg cursor-pointer"
            >
              <Save className="w-4 h-4" />
              <span>Save Changes</span>
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
