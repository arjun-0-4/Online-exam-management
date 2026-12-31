import { useState } from 'react';
import {
  Database,
  RotateCcw,
  Save,
  ShieldAlert,
  Sliders,
} from 'lucide-react';
import { isSupabaseConfigured } from '../../lib/supabase';
import { PortalPreferences } from '../../types/exam';
import { ConfirmDialog } from '../../components/common/ConfirmDialog';

interface AdminSettingsPageProps {
  preferences: PortalPreferences;
  onSavePreferences: (prefs: PortalPreferences) => void;
  onResetDemoData: () => void;
}

export function AdminSettingsPage({
  preferences,
  onSavePreferences,
  onResetDemoData,
}: AdminSettingsPageProps) {
  const [form, setForm] = useState<PortalPreferences>(preferences);
  const [resetOpen, setResetOpen] = useState(false);

  const handleSave = () => {
    onSavePreferences({
      ...form,
      defaultWarningLimit: Math.max(1, Math.min(20, form.defaultWarningLimit)),
    });
  };

  return (
    <div className="space-y-6 max-w-3xl">
      {/* Default Monitoring & Alerts */}
      <section className="bg-white rounded-xl border border-[#E2E8F2] p-6 space-y-5">
        <div className="flex items-start gap-3 border-b border-[#EEF2F7] pb-3">
          <span className="w-9 h-9 rounded-lg bg-[#E8F1FC] text-[#1D4ED8] flex items-center justify-center shrink-0">
            <Sliders className="w-4.5 h-4.5" />
          </span>
          <div>
            <h2 className="text-base font-semibold font-display text-[#0B1F3A]">
              Examination &amp; Notification Preferences
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Default monitoring rules applied when creating new examinations
            </p>
          </div>
        </div>

        <div className="space-y-4">
          <label className="flex items-start justify-between gap-4 p-3.5 rounded-xl bg-[#F8FAFD] border border-[#E2E8F2] cursor-pointer">
            <div>
              <p className="text-sm font-medium text-[#0B1F3A]">
                Exam Announcement Alerts
              </p>
              <p className="text-xs text-slate-500 mt-0.5">
                Show in-app notification reminders for published and upcoming
                exams (demo mode, no external email sent).
              </p>
            </div>
            <input
              type="checkbox"
              checked={form.emailAlerts}
              onChange={(e) =>
                setForm({ ...form, emailAlerts: e.target.checked })
              }
              className="mt-1 w-4 h-4 rounded text-[#1D4ED8]"
            />
          </label>

          <label className="flex items-start justify-between gap-4 p-3.5 rounded-xl bg-[#F8FAFD] border border-[#E2E8F2] cursor-pointer">
            <div>
              <p className="text-sm font-medium text-[#0B1F3A]">
                Student Exam Reminders
              </p>
              <p className="text-xs text-slate-500 mt-0.5">
                Allow students to set persistent browser reminders for upcoming
                examinations.
              </p>
            </div>
            <input
              type="checkbox"
              checked={form.reminderAlerts}
              onChange={(e) =>
                setForm({ ...form, reminderAlerts: e.target.checked })
              }
              className="mt-1 w-4 h-4 rounded text-[#1D4ED8]"
            />
          </label>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
            <div>
              <label className="block text-sm font-medium text-[#0B1F3A] mb-1">
                Default Tab-Switch Warning Limit
              </label>
              <input
                type="number"
                min={1}
                max={20}
                value={form.defaultWarningLimit}
                onChange={(e) =>
                  setForm({
                    ...form,
                    defaultWarningLimit: Number(e.target.value) || 3,
                  })
                }
                className="w-full max-w-[160px] px-3 py-2 text-sm font-mono border border-[#CBD5E1] rounded-lg focus:outline-none focus:border-[#2563EB]"
              />
            </div>

            <label className="flex items-start gap-2.5 pt-6 cursor-pointer">
              <input
                type="checkbox"
                checked={form.autoSubmitOnViolationDefault}
                onChange={(e) =>
                  setForm({
                    ...form,
                    autoSubmitOnViolationDefault: e.target.checked,
                  })
                }
                className="mt-0.5 w-4 h-4 rounded text-[#1D4ED8]"
              />
              <span className="text-xs text-slate-700 leading-relaxed">
                Auto-submit by default when a student hits the warning limit
              </span>
            </label>
          </div>
        </div>

        <div className="flex justify-end pt-3 border-t border-[#EEF2F7]">
          <button
            type="button"
            onClick={handleSave}
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#0B1F3A] hover:bg-[#1A4070] text-white text-sm font-semibold rounded-lg cursor-pointer"
          >
            <Save className="w-4 h-4" />
            <span>Save Preferences</span>
          </button>
        </div>
      </section>

      {/* Backend Readiness Status */}
      <section className="bg-white rounded-xl border border-[#E2E8F2] p-6 space-y-4">
        <div className="flex items-start gap-3">
          <span className="w-9 h-9 rounded-lg bg-slate-100 text-slate-700 flex items-center justify-center shrink-0">
            <Database className="w-4.5 h-4.5" />
          </span>
          <div>
            <h3 className="text-base font-semibold font-display text-[#0B1F3A]">
              Environment &amp; Integration Status
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Connected to Supabase Postgres with local browser cache fallback
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
          {[
            {
              label: 'Data Persistence',
              status: isSupabaseConfigured
                ? 'Supabase Postgres + localStorage cache'
                : 'Browser localStorage (Offline fallback)',
            },
            {
              label: 'Supabase Project',
              status: isSupabaseConfigured
                ? "Connected (arjun-0-4's Project)"
                : 'Not Configured',
            },
            { label: 'AI Question Generator', status: 'Local Mock Draft Engine' },
            { label: 'Email / File Storage', status: 'Not Connected (Metadata Only)' },
          ].map((row) => (
            <div
              key={row.label}
              className="bg-[#F8FAFD] border border-[#E2E8F2] rounded-lg px-3.5 py-2.5"
            >
              <p className="font-semibold text-[#0B1F3A]">{row.label}</p>
              <p className="text-slate-500 mt-0.5">{row.status}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Reset Demo Data */}
      <section className="bg-white rounded-xl border border-red-200 p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <span className="w-9 h-9 rounded-lg bg-red-50 text-red-600 flex items-center justify-center shrink-0">
            <ShieldAlert className="w-4.5 h-4.5" />
          </span>
          <div>
            <h3 className="text-sm font-semibold font-display text-[#0B1F3A]">
              Reset Local Demo Data
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Restore default students, exams, questions, syllabi, topics,
              results, and sample support tickets.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setResetOpen(true)}
          className="inline-flex items-center justify-center gap-2 px-4 py-2 text-xs font-semibold text-red-700 bg-red-50 hover:bg-red-100 border border-red-200 rounded-lg cursor-pointer whitespace-nowrap shrink-0"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>Reset Demo Data</span>
        </button>
      </section>

      <ConfirmDialog
        open={resetOpen}
        onClose={() => setResetOpen(false)}
        onConfirm={() => {
          setResetOpen(false);
          onResetDemoData();
        }}
        title="Reset all local demo data?"
        message="This will clear your local browser changes and restore the initial sample dataset. This action cannot be undone."
        confirmLabel="Reset Everything"
        tone="danger"
      />
    </div>
  );
}
