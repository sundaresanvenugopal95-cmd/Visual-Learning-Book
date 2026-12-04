/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        paper: {
          50: '#fdfbf6',
          100: '#f9f4ea',
          200: '#f2e9da',
          300: '#e7d8c2',
          400: '#d5bfa0',
        },
        ink: {
          DEFAULT: '#27221b',
          soft: '#4d453a',
          muted: '#8a7c69',
          faint: '#b4a897',
        },
        clay: {
          50: '#fbf1ec',
          100: '#f5ded3',
          200: '#ecc1ad',
          300: '#df9b7e',
          400: '#cc7554',
          500: '#b4583a',
          600: '#9a452e',
          700: '#7c3626',
          800: '#5c291f',
        },
        forest: {
          50: '#f1f4ef',
          100: '#dfe7da',
          200: '#c1d0ba',
          300: '#9bb392',
          400: '#78956f',
          500: '#5c7a53',
          600: '#476143',
          700: '#394d37',
          800: '#2e3d2d',
        },
        navy: {
          500: '#41566d',
          700: '#2f4053',
          900: '#1e2b39',
        },
      },
      fontFamily: {
        serif: ['"Newsreader Variable"', 'Newsreader', 'Georgia', 'serif'],
        sans: ['"Manrope Variable"', 'Manrope', 'system-ui', 'sans-serif'],
      },
      opacity: {
        6: '.06',
        8: '.08',
        12: '.12',
        15: '.15',
        18: '.18',
        35: '.35',
        45: '.45',
        55: '.55',
        65: '.65',
        85: '.85',
      },
      boxShadow: {
        book: '0 2px 4px rgba(67, 48, 25, .08), 0 18px 40px -18px rgba(55, 39, 20, .45)',
        'book-lg': '0 4px 8px rgba(67, 48, 25, .1), 0 32px 70px -24px rgba(45, 31, 15, .55)',
        paper: '0 1px 2px rgba(67, 48, 25, .08), 0 10px 30px -14px rgba(67, 48, 25, .25)',
        float: '0 12px 40px -12px rgba(39, 34, 27, .28)',
      },
      animation: {
        'fade-up': 'fadeUp .5s cubic-bezier(.22,1,.36,1) both',
        shimmer: 'shimmer 1.8s ease-in-out infinite',
      },
      keyframes: {
        fadeUp: {
          from: { opacity: '0', transform: 'translateY(10px)' },
          to: { opacity: '1', transform: 'translateY(0)' },
        },
        shimmer: {
          '0%, 100%': { opacity: '.45' },
          '50%': { opacity: '1' },
        },
      },
      transitionTimingFunction: {
        'out-expo': 'cubic-bezier(.22,1,.36,1)',
      },
    },
  },
  plugins: [],
}
