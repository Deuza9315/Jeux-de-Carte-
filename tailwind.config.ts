import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        cafe: {
          bg: '#1a0f08',
          wood: '#3a2418',
          brass: '#c89b4a',
          brassDark: '#8a6a2e',
          ivory: '#f4e9d0',
          felt: '#0f4c3a',
          feltDark: '#0a3527',
          ember: '#e85a2a',
        },
      },
      fontFamily: {
        display: ['"Cormorant Garamond"', 'serif'],
        body: ['"Inter"', 'system-ui', 'sans-serif'],
      },
      keyframes: {
        smokeRise: {
          '0%': { transform: 'translateY(0) scale(1)', opacity: '0.6' },
          '100%': { transform: 'translateY(-120px) scale(1.8)', opacity: '0' },
        },
        shake: {
          '0%,100%': { transform: 'translateX(0)' },
          '20%,60%': { transform: 'translateX(-6px)' },
          '40%,80%': { transform: 'translateX(6px)' },
        },
        pulseRed: {
          '0%,100%': { boxShadow: '0 0 0 0 rgba(232,90,42,0.6)' },
          '50%': { boxShadow: '0 0 0 14px rgba(232,90,42,0)' },
        },
        cardDeal: {
          '0%': { opacity: '0', filter: 'brightness(1.4)' },
          '100%': { opacity: '1', filter: 'brightness(1)' },
        },
        discardDrop: {
          '0%': {
            opacity: '0',
            transform: 'translateY(-70px) rotate(-12deg) scale(0.9)',
          },
          '60%': {
            opacity: '1',
            transform: 'translateY(6px) rotate(2deg) scale(1.02)',
          },
          '100%': {
            opacity: '1',
            transform: 'translateY(0) rotate(0) scale(1)',
          },
        },
        boardPose: {
          '0%': {
            opacity: '0',
            transform: 'scale(0.7) translateY(-12px)',
          },
          '60%': {
            opacity: '1',
            transform: 'scale(1.06) translateY(2px)',
          },
          '100%': {
            opacity: '1',
            transform: 'scale(1) translateY(0)',
          },
        },
      },
      animation: {
        'smoke-rise': 'smokeRise 2.4s ease-out forwards',
        shake: 'shake 0.4s ease-in-out',
        'pulse-red': 'pulseRed 0.8s ease-out',
        'card-deal': 'cardDeal 0.35s ease-out both',
        'discard-drop': 'discardDrop 0.45s ease-out both',
        'board-pose': 'boardPose 0.5s ease-out both',
      },
    },
  },
  plugins: [],
};

export default config;
