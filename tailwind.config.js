/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        night: { DEFAULT: '#101A33', 900: '#0A1124', 800: '#101A33', 700: '#18254A', 600: '#22315E' },
        electric: { DEFAULT: '#3478F6', 400: '#5B93F8', 600: '#1F63E0' },
        violet: { DEFAULT: '#7856FF', 400: '#9479FF', 600: '#5E3BEA' },
      },
      fontFamily: {
        sans: ['-apple-system', 'BlinkMacSystemFont', '"SF Pro Text"', '"SF Pro Display"', '"Segoe UI"', 'Roboto', 'Helvetica', 'Arial', 'sans-serif'],
        rounded: ['ui-rounded', '"SF Pro Rounded"', '-apple-system', 'BlinkMacSystemFont', 'sans-serif'],
      },
      borderRadius: { card: '26px' },
      boxShadow: {
        card: '0 10px 30px -12px rgba(16,26,51,0.35)',
        glow: '0 12px 40px -10px rgba(120,86,255,0.55)',
      },
    },
  },
  plugins: [],
};
