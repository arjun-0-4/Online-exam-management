import { CheckCircle2, Info, X } from 'lucide-react';

export interface ToastMessage {
  id: number;
  text: string;
  tone?: 'success' | 'info';
}

interface ToastProps {
  toast: ToastMessage | null;
  onDismiss: () => void;
}

export function Toast({ toast, onDismiss }: ToastProps) {
  if (!toast) return null;

  const isSuccess = toast.tone !== 'info';

  return (
    <div className="fixed bottom-5 right-5 z-50 animate-toast-enter">
      <div
        role="status"
        className="flex items-center gap-3 px-4 py-3 bg-[#0B1F3A] text-white rounded-lg shadow-xl border border-[#1A4070] max-w-sm"
      >
        {isSuccess ? (
          <CheckCircle2 className="w-4 h-4 text-sky-300 shrink-0" />
        ) : (
          <Info className="w-4 h-4 text-sky-300 shrink-0" />
        )}
        <p className="text-sm font-medium leading-snug">{toast.text}</p>
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Dismiss notification"
          className="ml-1 p-1 text-slate-300 hover:text-white rounded transition-colors cursor-pointer shrink-0"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
