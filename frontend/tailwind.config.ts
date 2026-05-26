import type { Config } from 'tailwindcss'

export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  safelist: [
    // Static color tokens used in dynamic maps
    'text-navy', 'text-gold', 'text-emerald', 'text-crimson', 'text-azure', 'text-amber',
    'bg-navy', 'bg-gold', 'bg-emerald', 'bg-crimson', 'bg-azure',
    'bg-gold/10', 'bg-emerald/10', 'bg-crimson/10', 'bg-azure/10', 'bg-amber/10',
    'border-gold/30', 'border-emerald/30', 'border-crimson/30', 'border-azure/30',
    'text-stone-400', 'text-stone-500', 'text-stone-600',
    // Legacy dark theme tokens (kept for backward compat)
    'text-mint', 'text-saffron', 'text-coral', 'text-indigo', 'text-leaf', 'text-canvas',
    'bg-mint-dim', 'bg-saffron-dim', 'bg-coral-dim', 'bg-indigo-dim', 'bg-leaf/10', 'bg-ink-muted',
    'border-mint/20', 'border-saffron/20', 'border-coral/20', 'border-indigo/20',
  ],
  theme: {
    extend: {
      colors: {
        // Corporate light theme — primary palette
        navy: {
          DEFAULT: '#0D1F3C',
          light: '#1A3B6E',
          soft: '#2A4A7F',
          muted: '#E8EDF5',
          50: '#F0F4FA',
          100: '#D6E0F0',
        },
        gold: {
          DEFAULT: '#B8860B',
          light: '#D4A017',
          soft: '#FFF8E7',
          dim: 'rgba(184,134,11,0.12)',
        },
        emerald: {
          DEFAULT: '#1E5C38',
          light: '#2E7D4F',
          soft: '#E8F5EE',
          dim: 'rgba(30,92,56,0.12)',
        },
        crimson: {
          DEFAULT: '#B01212',
          light: '#D32F2F',
          soft: '#FFEBEE',
          dim: 'rgba(176,18,18,0.10)',
        },
        azure: {
          DEFAULT: '#1565C0',
          light: '#1976D2',
          soft: '#E3F2FD',
          dim: 'rgba(21,101,192,0.10)',
        },
        amber: {
          DEFAULT: '#E65100',
          light: '#F57C00',
          soft: '#FFF3E0',
          dim: 'rgba(230,81,0,0.10)',
        },
        slate: {
          50: '#F8FAFC',
          100: '#F1F5F9',
          200: '#E2E8F0',
          300: '#CBD5E1',
          400: '#94A3B8',
          500: '#64748B',
          600: '#475569',
          700: '#334155',
          800: '#1E293B',
          900: '#0F172A',
        },
        // Legacy dark tokens — kept so old components don't break
        ink: '#10131E',
        'ink-soft': '#161B2E',
        'ink-muted': '#1E2744',
        canvas: '#F7FAFF',
        mint: {
          DEFAULT: '#22C7B8',
          soft: '#D9FBF7',
          dim: 'rgba(34,199,184,0.15)',
        },
        saffron: {
          DEFAULT: '#FFB020',
          soft: '#FFF1D5',
          dim: 'rgba(255,176,32,0.15)',
        },
        coral: {
          DEFAULT: '#FF6B6B',
          soft: '#FFE1E1',
          dim: 'rgba(255,107,107,0.15)',
        },
        indigo: {
          DEFAULT: '#4F46E5',
          soft: '#E8E7FF',
          dim: 'rgba(79,70,229,0.15)',
        },
        leaf: {
          DEFAULT: '#17A673',
          soft: '#DDF8EA',
        },
      },
      fontFamily: {
        serif: ['Playfair Display', 'Georgia', 'serif'],
        sans: ['Inter', 'system-ui', 'sans-serif'],
        mono: ['JetBrains Mono', 'Fira Code', 'monospace'],
      },
      boxShadow: {
        card: '0 1px 3px rgba(0,0,0,0.06), 0 4px 16px rgba(0,0,0,0.04)',
        'card-hover': '0 4px 24px rgba(13,31,60,0.12), 0 1px 4px rgba(0,0,0,0.06)',
        'nav-active': 'inset 3px 0 0 #B8860B',
        panel: '0 0 0 1px rgba(0,0,0,0.05), 0 8px 32px rgba(0,0,0,0.08)',
        gold: '0 4px 16px rgba(184,134,11,0.25)',
      },
      animation: {
        'pulse-gold': 'pulse-gold 2s cubic-bezier(0.4,0,0.6,1) infinite',
        'slide-in': 'slide-in 0.3s ease-out',
        'fade-in': 'fade-in 0.2s ease-out',
        'spin-slow': 'spin 3s linear infinite',
        shimmer: 'shimmer 1.5s infinite',
      },
      keyframes: {
        'pulse-gold': {
          '0%,100%': { opacity: '1' },
          '50%': { opacity: '0.5' },
        },
        'slide-in': {
          '0%': { transform: 'translateX(-16px)', opacity: '0' },
          '100%': { transform: 'translateX(0)', opacity: '1' },
        },
        'fade-in': {
          '0%': { opacity: '0', transform: 'translateY(6px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        shimmer: {
          '0%': { backgroundPosition: '-200% 0' },
          '100%': { backgroundPosition: '200% 0' },
        },
      },
      backgroundImage: {
        'gradient-radial': 'radial-gradient(ellipse at center, var(--tw-gradient-stops))',
        'sidebar-gradient': 'linear-gradient(180deg, #0D1F3C 0%, #091628 100%)',
        shimmer: 'linear-gradient(90deg, #f0f4fa 25%, #e8edf5 50%, #f0f4fa 75%)',
      },
    },
  },
  plugins: [],
} satisfies Config
