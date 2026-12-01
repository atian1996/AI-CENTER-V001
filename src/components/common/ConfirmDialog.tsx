import React, { useEffect } from 'react';
import { AlertTriangle, Info, ShieldAlert, X } from 'lucide-react';
import { useApp } from '../../context/AppContext';

export const ConfirmDialog: React.FC = () => {
  const { confirmDialog, closeConfirmDialog, isAdminMode } = useApp();

  useEffect(() => {
    if (!confirmDialog) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        confirmDialog.onCancel?.();
        closeConfirmDialog();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [confirmDialog, closeConfirmDialog]);

  if (!confirmDialog) return null;

  const {
    title,
    message,
    confirmText = '确认',
    cancelText = '取消',
    variant = 'default',
    hideCancel = false,
    onConfirm,
    onCancel
  } = confirmDialog;

  const isDark = isAdminMode;

  const handleCancel = () => {
    onCancel?.();
    closeConfirmDialog();
  };

  const handleConfirm = () => {
    onConfirm?.();
    closeConfirmDialog();
  };

  const Icon =
    variant === 'danger'
      ? ShieldAlert
      : variant === 'warning'
      ? AlertTriangle
      : Info;

  const iconBoxClass =
    variant === 'danger'
      ? isDark
        ? 'bg-rose-500/15 text-rose-400 border-rose-500/30'
        : 'bg-rose-50 text-rose-600 border-rose-200'
      : variant === 'warning'
      ? isDark
        ? 'bg-amber-500/15 text-amber-400 border-amber-500/30'
        : 'bg-amber-50 text-amber-600 border-amber-200'
      : isDark
      ? 'bg-indigo-500/15 text-indigo-400 border-indigo-500/30'
      : 'bg-slate-100 text-slate-800 border-slate-200';

  const confirmBtnClass =
    variant === 'danger'
      ? 'bg-rose-600 hover:bg-rose-700 text-white'
      : variant === 'warning'
      ? 'bg-amber-600 hover:bg-amber-700 text-white'
      : isDark
      ? 'bg-indigo-600 hover:bg-indigo-700 text-white'
      : 'bg-slate-900 hover:bg-slate-800 text-white';

  return (
    <div
      className="fixed inset-0 z-[260] flex items-center justify-center p-4 bg-black/55 backdrop-blur-[2px] animate-fade-in"
      onClick={handleCancel}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className={`w-full max-w-md rounded-2xl border shadow-2xl overflow-hidden ${
          isDark
            ? 'bg-slate-900 border-slate-700/80 text-slate-100'
            : 'bg-white border-slate-200 text-slate-900'
        }`}
      >
        <div className="p-5 flex items-start gap-3.5">
          <div className={`w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 ${iconBoxClass}`}>
            <Icon className="w-5 h-5" />
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-start justify-between gap-2">
              <h3 className={`text-sm font-bold leading-snug ${isDark ? 'text-white' : 'text-slate-900'}`}>
                {title}
              </h3>
              <button
                type="button"
                onClick={handleCancel}
                className={`p-1 rounded-lg transition cursor-pointer shrink-0 ${
                  isDark ? 'text-slate-400 hover:text-white hover:bg-slate-800' : 'text-slate-400 hover:text-slate-700 hover:bg-slate-100'
                }`}
                aria-label="关闭"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className={`mt-2 text-xs leading-relaxed whitespace-pre-line ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>
              {message}
            </p>
          </div>
        </div>

        <div
          className={`px-5 py-3.5 border-t flex items-center justify-end gap-2.5 ${
            isDark ? 'border-slate-800 bg-slate-950/60' : 'border-slate-100 bg-slate-50/80'
          }`}
        >
          {!hideCancel && (
            <button
              type="button"
              onClick={handleCancel}
              className={`px-4 py-2 rounded-xl text-xs font-semibold border transition cursor-pointer ${
                isDark
                  ? 'border-slate-700 bg-slate-800 text-slate-200 hover:bg-slate-700'
                  : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-100'
              }`}
            >
              {cancelText}
            </button>
          )}
          <button
            type="button"
            onClick={handleConfirm}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition cursor-pointer shadow-xs ${confirmBtnClass}`}
          >
            {confirmText}
          </button>
        </div>
      </div>
    </div>
  );
};
