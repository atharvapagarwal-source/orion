/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        orion: {
          canvas: '#F4F7F6',
          surface: '#FFFFFF',
          muted: '#F1F5F9',
          border: '#E2E8F0',
          accent: '#0D9488', // teal-600
          accentHover: '#0F766E', // teal-700
          mint: '#10B981',
          amber: '#D97706',
          rose: '#E11D48',
          indigo: '#4F46E5',
        }
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
        display: ['Outfit', 'sans-serif'],
      },
      boxShadow: {
        glow: '0 0 20px rgba(6, 182, 212, 0.15)',
        'glow-lg': '0 0 30px rgba(6, 182, 212, 0.25)',
      }
    },
  },
  plugins: [],
}
