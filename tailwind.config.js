/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        navy: 'var(--navy)', blue: 'var(--blue)', teal: 'var(--teal)',
        gold: 'var(--gold)', ink: 'var(--text)', surface: 'var(--surface)',
      },
      fontFamily: { sans: ['Inter', 'sans-serif'], display: ['Space Grotesk', 'sans-serif'] },
    },
  },
  plugins: [],
};
