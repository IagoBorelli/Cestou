/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: 'class',
  content: ["./frontend/**/*.{html,js}"],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
      },
      colors: {
        brand: {
          emerald: '#10B981',
          emeraldDark: '#059669',
          navy: '#172554',
          navyLight: '#1E3A8A',
        },
        surface: {
          bg: '#F8FAFC',
          card: '#FFFFFF',
          border: '#E2E8F0',
        },
        ink: {
          primary: '#1E293B',
          secondary: '#64748B',
        }
      },
      boxShadow: {
        soft: '0 2px 10px -2px rgba(15, 23, 42, 0.05), 0 1px 3px -1px rgba(15, 23, 42, 0.03)',
        card: '0 1px 3px 0 rgba(15, 23, 42, 0.06), 0 1px 2px -1px rgba(15, 23, 42, 0.04)',
      }
    },
  },
  plugins: [],
};