/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,jsx}",
  ],
  theme: {
    extend: {
      colors: {
        cream: {
          DEFAULT: '#F5F0E8',
          dark: '#ECE6D7',
          border: '#E5DFD3',
        },
        ink: {
          DEFAULT: '#1A1A1A',
          soft: '#6B6B6B',
          faint: '#9CA3AF',
        },
        teal: {
          DEFAULT: '#2C9DAB',
          dark: '#1F7782',
          soft: '#E8F4F6',
        },
        navy: '#1E3A5F',
        success: {
          DEFAULT: '#2D7D5A',
          soft: '#E1F1E8',
        },
        warning: {
          DEFAULT: '#B8860B',
          soft: '#FAF0DD',
        },
        danger: {
          DEFAULT: '#9B2C2C',
          soft: '#FCE7E7',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
      },
    },
  },
  plugins: [],
}
