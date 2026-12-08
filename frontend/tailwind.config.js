/** @type {import('tailwindcss').Config} */
const v = (name) => `rgb(var(--${name}) / <alpha-value>)`
const scale = (name) =>
  Object.fromEntries([50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950].map((s) => [s, v(`${name}-${s}`)]))

export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        brand: scale('brand'),
        accent: scale('accent'),
        page: v('page'),
        surface: v('surface'),
        tint: { 1: v('tint-1'), 2: v('tint-2'), 3: v('tint-3') },
        ink: { DEFAULT: v('ink'), soft: v('ink-soft'), muted: v('ink-muted') },
        glow: v('glow'),
        grad: { from: v('grad-from'), to: v('grad-to') },
        primary: { DEFAULT: v('primary'), hover: v('primary-hover'), ink: v('primary-ink') },
        success: { DEFAULT: v('success'), soft: v('success-soft'), ink: v('success-ink') },
        warning: { DEFAULT: v('warning'), soft: v('warning-soft'), ink: v('warning-ink') },
        danger: { DEFAULT: v('danger'), soft: v('danger-soft'), ink: v('danger-ink') },
        sidebar: { from: v('sidebar-from'), to: v('sidebar-to'), ink: v('sidebar-ink'), muted: v('sidebar-muted') },
      },
      fontFamily: {
        sans: ['Inter', 'ui-sans-serif', 'system-ui', '-apple-system', 'Segoe UI', 'Roboto', 'sans-serif'],
      },
      boxShadow: {
        card: '0 1px 2px rgb(15 23 42 / 0.04), 0 4px 16px -4px rgb(15 23 42 / 0.08)',
        glow: '0 10px 30px -8px rgb(var(--glow) / 0.45)',
      },
      keyframes: {
        'fade-up': { '0%': { opacity: '0', transform: 'translateY(14px)' }, '100%': { opacity: '1', transform: 'none' } },
        'fade-in': { '0%': { opacity: '0' }, '100%': { opacity: '1' } },
        float: { '0%,100%': { transform: 'translate3d(0,0,0)' }, '50%': { transform: 'translate3d(0,-14px,0)' } },
        blob: {
          '0%,100%': { transform: 'translate3d(0,0,0) scale(1)' },
          '33%': { transform: 'translate3d(24px,-18px,0) scale(1.06)' },
          '66%': { transform: 'translate3d(-18px,14px,0) scale(0.96)' },
        },
        dash: { to: { strokeDashoffset: '-24' } },
        'pulse-ring': { '0%': { transform: 'scale(0.9)', opacity: '0.7' }, '100%': { transform: 'scale(1.6)', opacity: '0' } },
        pop: { '0%': { opacity: '0', transform: 'translateY(-4px) scale(0.98)' }, '100%': { opacity: '1', transform: 'none' } },
      },
      animation: {
        'fade-up': 'fade-up 0.6s cubic-bezier(.2,.7,.2,1) both',
        'fade-in': 'fade-in 0.35s ease-out both',
        float: 'float 6s ease-in-out infinite',
        blob: 'blob 16s ease-in-out infinite',
        dash: 'dash 1.2s linear infinite',
        'pulse-ring': 'pulse-ring 2s ease-out infinite',
        pop: 'pop 0.16s ease-out both',
      },
    },
  },
  plugins: [],
}
