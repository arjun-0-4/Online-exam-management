import { ArrowLeft, Compass } from 'lucide-react';
import { AppPage, UserRole } from '../types/exam';

interface NotFoundPageProps {
  role: UserRole;
  attemptedPage?: string;
  onNavigate: (page: AppPage) => void;
}

export function NotFoundPage({
  role,
  attemptedPage,
  onNavigate,
}: NotFoundPageProps) {
  const homePage: AppPage =
    role === 'admin' ? 'admin-dashboard' : 'student-dashboard';

  return (
    <div className="bg-white rounded-2xl border border-[#E2E8F2] p-10 sm:p-14 text-center max-w-xl mx-auto my-8 space-y-5">
      <div className="w-14 h-14 rounded-2xl bg-[#E8F1FC] text-[#1D4ED8] flex items-center justify-center mx-auto">
        <Compass className="w-7 h-7" />
      </div>
      <div className="space-y-2">
        <p className="text-xs font-mono font-bold text-[#1D4ED8] tracking-widest uppercase">
          Error 404
        </p>
        <h2 className="text-2xl sm:text-3xl font-bold font-display text-[#0B1F3A]">
          Page Not Found
        </h2>
        <p className="text-sm text-slate-600 leading-relaxed max-w-md mx-auto">
          The page you tried to access does not exist or is not available for
          your current role
          {attemptedPage ? (
            <>
              {' '}
              (<code className="font-mono text-xs bg-[#F1F5FA] px-1.5 py-0.5 rounded">{attemptedPage}</code>)
            </>
          ) : null}
          .
        </p>
      </div>
      <button
        type="button"
        onClick={() => onNavigate(homePage)}
        className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#0B1F3A] hover:bg-[#1A4070] text-white text-sm font-semibold rounded-lg transition-colors cursor-pointer"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>Back to {role === 'admin' ? 'Admin' : 'Student'} Dashboard</span>
      </button>
    </div>
  );
}
