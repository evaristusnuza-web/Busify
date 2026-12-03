/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        brand: {
          50: '#EFF5FE',
          100: '#DCE8FC',
          200: '#B9D0F9',
          300: '#7FA9F2',
          400: '#3E7BE8',
          500: '#1D5FCC',
          600: '#174AA6',
          700: '#123A80',
          800: '#0D2C63',
          900: '#0A2149',
          950: '#061733',
        },
        sky: { 400: '#38BDF8', 500: '#0EA5E9' },
      },
      fontFamily: {
        sans: ['"Plus Jakarta Sans Variable"', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        card: '0 6px 24px -8px rgba(10, 33, 73, 0.14)',
        float: '0 12px 40px -12px rgba(10, 33, 73, 0.35)',
        nav: '0 -8px 30px -12px rgba(10, 33, 73, 0.25)',
      },
      animation: {
        'pulse-slow': 'pulse 2.6s ease-in-out infinite',
        'ping-slow': 'ping 2.2s cubic-bezier(0,0,0.2,1) infinite',
        'slide-up': 'slideUp .35s cubic-bezier(.16,1,.3,1)',
        'fade-in': 'fadeIn .3s ease',
        'bus-bob': 'busBob 1.6s ease-in-out infinite',
      },
      keyframes: {
        slideUp: { '0%': { transform: 'translateY(24px)', opacity: 0 }, '100%': { transform: 'translateY(0)', opacity: 1 } },
        fadeIn: { '0%': { opacity: 0 }, '100%': { opacity: 1 } },
        busBob: { '0%,100%': { transform: 'translateY(0)' }, '50%': { transform: 'translateY(-3px)' } },
      },
    },
  },
  plugins: [],
};
