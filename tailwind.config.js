/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        obsidian: '#0A090C',
        'obsidian-card': '#16141C',
        'obsidian-glass': 'rgba(15, 16, 22, 0.88)',
        'champagne-gold': '#DFBE6A',
        'gold-bright': '#E8CA7A',
        'gold-light': '#F3E5AB',
        'gold-deep': '#BA9844',
        platinum: '#F1F2F6',
        ash: '#9CA1B5',
        'ash-muted': '#71717A',
        charcoal: '#2E2B38',
        'mineral-surface': '#16141C',
        'mineral-field': '#211E29',
        'emerald-mineral': '#0F2922',
        'danger-mineral': '#2B1219',
        'warning-mineral': '#2E210D',
        'dark-bg': '#0A090C',
        'dark-surface': '#16141C',
        'dark-card': '#211E29',
        'dark-border': '#2E2B38',
      },
      fontFamily: {
        montserrat: ['Montserrat', 'sans-serif'],
        display: ['Syne', 'Montserrat', 'sans-serif'],
      },
    },
  },
  plugins: [],
}
