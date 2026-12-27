/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      // The values are in src/styles/base.css.
      colors: {
        amber: { glow: 'rgb(var(--amber-rgb) / <alpha-value>)' },
        paper: 'rgb(var(--paper-rgb) / <alpha-value>)',
      },
    },
  },
  plugins: [],
};
