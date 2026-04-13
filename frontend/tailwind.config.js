/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        vault: {
          bg: '#0A0A0A',
          'bg-secondary': '#141414',
          card: '#1C1C1C',
          accent: '#E8FF00',
          text: '#F5F5F5',
          'text-secondary': '#8A8A8A',
          muted: '#4A4A4A',
          border: '#2A2A2A',
          success: '#22C55E',
          warning: '#F59E0B',
          danger: '#EF4444',
        },
      },
      fontFamily: {
        display: ['"Bebas Neue"', 'sans-serif'],
        sans: ['"DM Sans"', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'monospace'],
      },
    },
  },
  plugins: [],
};
