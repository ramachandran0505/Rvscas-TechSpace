import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { Icons } from './Icons';

const ToastCtx = createContext(null);

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const [dialog, setDialog] = useState(null);
  const cancelRef = useRef(null);
  const timersRef = useRef(new Map());

  const dismiss = useCallback((id) => {
    const timer = timersRef.current.get(id);
    if (timer) {
      window.clearTimeout(timer);
      timersRef.current.delete(id);
    }
    setToasts((list) => list.filter((t) => t.id !== id));
  }, []);

  const toast = useCallback((message, type = 'info') => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setToasts((list) => [...list, { id, message, type }]);
    const timer = window.setTimeout(() => dismiss(id), 4200);
    timersRef.current.set(id, timer);
  }, [dismiss]);

  useEffect(() => {
    const timers = timersRef.current;
    return () => {
      timers.forEach((timer) => window.clearTimeout(timer));
      timers.clear();
    };
  }, []);

  const confirm = useCallback((opts) => new Promise((resolve) => {
    const cfg = typeof opts === 'string' ? { message: opts } : opts;
    setDialog({
      title: cfg.title || 'Please confirm',
      message: cfg.message || 'Are you sure?',
      confirmLabel: cfg.confirmLabel || 'Confirm',
      danger: cfg.danger !== false,
      resolve,
    });
  }), []);

  useEffect(() => {
    if (!dialog) return undefined;
    const prev = document.activeElement;
    cancelRef.current?.focus();
    const onKey = (e) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        e.stopImmediatePropagation();
        dialog.resolve(false);
        setDialog(null);
        return;
      }
      if (e.key === 'Tab') {
        const btns = cancelRef.current?.parentElement?.querySelectorAll('button:not([disabled])');
        if (!btns?.length) return;
        const first = btns[0];
        const last = btns[btns.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    document.addEventListener('keydown', onKey, true);
    return () => {
      document.removeEventListener('keydown', onKey, true);
      prev?.focus?.();
    };
  }, [dialog]);

  return (
    <ToastCtx.Provider value={{ toast, confirm }}>
      {children}
      <div className="toast-stack" role="region" aria-label="Notifications" aria-live="polite">
        {toasts.map((t) => (
          <div key={t.id} className={`toast ${t.type}`} role="status">
            <span>{t.message}</span>
            <button
              type="button"
              className="input-addon-btn"
              style={{ position: 'static', color: '#fff' }}
              onClick={() => dismiss(t.id)}
              aria-label="Dismiss notification"
            >
              <Icons.Close size={16} />
            </button>
          </div>
        ))}
      </div>

      {dialog && (
        <div
          className="modal-bg"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) {
              dialog.resolve(false);
              setDialog(null);
            }
          }}
        >
          <div className="modal" style={{ width: 'min(440px, 100%)' }} role="alertdialog" aria-modal="true" aria-labelledby="confirm-title" aria-describedby="confirm-desc">
            <div className="modal-head">
              <h2 id="confirm-title" style={{ margin: 0, fontSize: '1.15rem' }}>{dialog.title}</h2>
            </div>
            <div className="modal-body">
              <p id="confirm-desc" style={{ margin: 0 }}>{dialog.message}</p>
            </div>
            <div className="modal-foot">
              <button
                ref={cancelRef}
                type="button"
                className="btn secondary"
                onClick={() => { dialog.resolve(false); setDialog(null); }}
              >
                Cancel
              </button>
              <button
                type="button"
                className={`btn ${dialog.danger ? 'danger' : ''}`}
                onClick={() => { dialog.resolve(true); setDialog(null); }}
              >
                {dialog.confirmLabel}
              </button>
            </div>
          </div>
        </div>
      )}
    </ToastCtx.Provider>
  );
}

export function useToast() {
  return useContext(ToastCtx);
}
