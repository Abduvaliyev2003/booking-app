import type { TelegramWebApp } from './types';

export function telegram(): TelegramWebApp | undefined {
  return window.Telegram?.WebApp;
}

export function getStartParam(): string | null {
  const fromTelegram = telegram()?.initDataUnsafe.start_param?.trim();
  if (fromTelegram) return fromTelegram;
  const params = new URLSearchParams(window.location.search);
  return params.get('tgWebAppStartParam') ?? params.get('startapp') ?? params.get('start_param');
}

export function getInitData(): string {
  return telegram()?.initData ?? '';
}

export function getTelegramLanguage(): 'uz' | 'ru' {
  return telegram()?.initDataUnsafe.user?.language_code?.toLowerCase().startsWith('ru') ? 'ru' : 'uz';
}

export function applyTelegramTheme(): void {
  const webApp = telegram();
  webApp?.ready();
  webApp?.expand();

  const root = document.documentElement;
  const theme = webApp?.themeParams;
  const scheme = webApp?.colorScheme ?? (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
  root.dataset.theme = scheme;
  if (webApp) root.dataset.telegram = 'true'; else delete root.dataset.telegram;
  root.style.colorScheme = scheme;
  root.style.setProperty('--tg-theme-bg-color', theme?.bg_color ?? (scheme === 'dark' ? '#15151b' : '#f7f7fb'));
  root.style.setProperty('--tg-theme-text-color', theme?.text_color ?? (scheme === 'dark' ? '#f6f5fb' : '#232235'));
  root.style.setProperty('--tg-theme-hint-color', theme?.hint_color ?? (scheme === 'dark' ? '#9695a4' : '#858395'));
  root.style.setProperty('--tg-theme-link-color', theme?.link_color ?? '#6d5ce8');
  root.style.setProperty('--tg-theme-button-color', theme?.button_color ?? '#6d5ce8');
  root.style.setProperty('--tg-theme-button-text-color', theme?.button_text_color ?? '#ffffff');
  root.style.setProperty('--tg-theme-secondary-bg-color', theme?.secondary_bg_color ?? (scheme === 'dark' ? '#202028' : '#ffffff'));
  root.style.setProperty('--tg-theme-section-bg-color', theme?.section_bg_color ?? (scheme === 'dark' ? '#202028' : '#ffffff'));
  root.style.setProperty('--app-accent', theme?.button_color ?? '#6d5ce8');
  root.style.setProperty('--app-danger', theme?.destructive_text_color ?? '#d6425b');
}

export function requestContactConsent(): Promise<boolean> {
  const webApp = telegram();
  if (!webApp?.requestContact) return Promise.resolve(false);
  return new Promise((resolve) => {
    let settled = false;
    const timer = window.setTimeout(() => {
      if (!settled) { settled = true; resolve(false); }
    }, 30_000);
    webApp.requestContact?.((shared) => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      resolve(shared);
    });
  });
}

export function confirmAction(message: string): Promise<boolean> {
  const webApp = telegram();
  if (!webApp?.showConfirm) return Promise.resolve(window.confirm(message));
  return new Promise((resolve) => webApp.showConfirm?.(message, resolve));
}

export function openBillingChat(): void {
  const username = import.meta.env.VITE_BOT_USERNAME?.replace(/^@/, '') || 'your_bot';
  const url = `https://t.me/${username}?start=billing`;
  const webApp = telegram();
  if (webApp?.openTelegramLink) webApp.openTelegramLink(url);
  else window.open(url, '_blank', 'noopener,noreferrer');
}
