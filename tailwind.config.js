/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        amber: { glow: '#ffb347' },
        paper: '#e8dcc0',
      },
    },
  },
  plugins: [],
};
