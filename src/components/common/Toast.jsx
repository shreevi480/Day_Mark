import React from 'react';
import { CheckCircle2, Info, AlertCircle, X } from 'lucide-react';
import { useDaymark } from '../../context/DaymarkContext';
import './Common.css';

export function Toast() {
  const { toast, clearToast } = useDaymark();
  if (!toast) return null;

  const Icon = toast.tone === 'success' ? CheckCircle2 : toast.tone === 'error' ? AlertCircle : Info;

  return (
    <div className={`dm-toast dm-toast-${toast.tone} fade-in`} role="status" aria-live="polite">
      <Icon size={16} />
      <span>{toast.message}</span>
      <button type="button" className="dm-toast-close" onClick={clearToast} aria-label="Dismiss notification">
        <X size={14} />
      </button>
    </div>
  );
}
