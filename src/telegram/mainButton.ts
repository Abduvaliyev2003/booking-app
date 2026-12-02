import { useEffect, useRef } from 'react';
import { telegram } from './webapp';

interface MainButtonOptions {
  text: string;
  visible: boolean;
  loading?: boolean;
  disabled?: boolean;
  onClick: () => void | Promise<void>;
}

export function useMainButton({ text, visible, loading = false, disabled = false, onClick }: MainButtonOptions): boolean {
  const callback = useRef(onClick);
  callback.current = onClick;

  useEffect(() => {
    const button = telegram()?.MainButton;
    if (!button) return;
    const handleClick = (): void => { void callback.current(); };
    button.setText(text);
    button.onClick(handleClick);
    if (visible) button.show(); else button.hide();
    if (loading) button.showProgress(true); else button.hideProgress();
    if (disabled || loading) button.disable(); else button.enable();
    return () => {
      button.offClick(handleClick);
      button.hideProgress();
      button.hide();
    };
  }, [text, visible, loading, disabled]);

  return Boolean(telegram()?.MainButton);
}
