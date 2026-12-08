/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: [
          'Inter',
          '-apple-system',
          'BlinkMacSystemFont',
          '"Segoe UI"',
          'Roboto',
          'sans-serif',
        ],
        mono: [
          '"JetBrains Mono"',
          'ui-monospace',
          'SFMono-Regular',
          'Menlo',
          'Monaco',
          'Consolas',
          'monospace',
        ],
      },
      colors: {
        brand: {
          500: '#10a37f',
          600: '#0d8a6a',
          700: '#0a7157',
        },
      },
      keyframes: {
        pulseDot: {
          '0%, 80%, 100%': { opacity: '0.25', transform: 'scale(0.85)' },
          '40%': { opacity: '1', transform: 'scale(1)' },
        },
      },
      animation: {
        'pulse-dot-1': 'pulseDot 1.2s infinite ease-in-out',
        'pulse-dot-2': 'pulseDot 1.2s 0.2s infinite ease-in-out',
        'pulse-dot-3': 'pulseDot 1.2s 0.4s infinite ease-in-out',
      },
    },
  },
  plugins: [],
};
