import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';
import { CheckCircle2, CircleAlert, X } from 'lucide-react';
import { hapticError } from '../telegram/haptics';
import { useI18n } from '../i18n';

interface ToastData { id: number; message: string; tone: 'success' | 'error' }
interface ToastContextValue { showToast: (message: string, tone?: ToastData['tone']) => void }
const ToastContext = createContext<ToastContextValue | null>(null);

export function ToastProvider({ children }: { children: ReactNode }) {
  const { t } = useI18n();
  const [toasts, setToasts] = useState<ToastData[]>([]);
  const showToast = useCallback((message: string, tone: ToastData['tone'] = 'error') => {
    const id = Date.now() + Math.random();
    if (tone === 'error') hapticError();
    setToasts((current) => [...current, { id, message, tone }]);
    window.setTimeout(() => setToasts((current) => current.filter((toast) => toast.id !== id)), 3400);
  }, []);
  const value = useMemo(() => ({ showToast }), [showToast]);
  return <ToastContext.Provider value={value}>
    {children}
    <div className="toast-stack" aria-live="polite">
      {toasts.map((toast) => <div className={`toast toast-${toast.tone}`} key={toast.id}>
        {toast.tone === 'success' ? <CheckCircle2 size={18} /> : <CircleAlert size={18} />}
        <span>{toast.message}</span>
        <button aria-label={t('dismiss')} onClick={() => setToasts((items) => items.filter((item) => item.id !== toast.id))}><X size={15} /></button>
      </div>)}
    </div>
  </ToastContext.Provider>;
}

export function useToast(): ToastContextValue {
  const context = useContext(ToastContext);
  if (!context) throw new Error('ToastProvider is missing');
  return context;
}
