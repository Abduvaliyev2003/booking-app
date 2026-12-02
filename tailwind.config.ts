import type { Config } from 'tailwindcss';

export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  darkMode: ['class', '[data-theme="dark"]'],
  theme: {
    extend: {
      colors: {
        ink: 'var(--tg-theme-text-color)',
        muted: 'var(--tg-theme-hint-color)',
        surface: 'var(--tg-theme-secondary-bg-color)',
        brand: 'var(--app-accent)',
      },
      boxShadow: { card: '0 12px 36px rgba(38, 34, 72, .08)' },
      borderRadius: { '4xl': '2rem' },
    },
  },
  plugins: [],
} satisfies Config;
