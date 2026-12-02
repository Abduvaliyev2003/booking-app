import { useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { telegram } from './webapp';

export function useTelegramBackButton(): void {
  const navigate = useNavigate();
  const location = useLocation();
  useEffect(() => {
    const button = telegram()?.BackButton;
    if (!button) return;
    const back = (): void => navigate(location.pathname === '/' ? '/bookings' : -1);
    if (location.pathname === '/') button.hide(); else button.show();
    button.onClick(back);
    return () => button.offClick(back);
  }, [navigate, location.pathname]);
}
