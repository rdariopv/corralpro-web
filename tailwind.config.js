/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./src/**/*.{html,ts}"
  ],
  theme: {
    extend: {
      colors: {
        solar: {
          bg: "#F7F5F0",
          surface: "#FFFFFF",
          border: "#C9C2B2",
          ink: "#141815",
          muted: "#4A5248",
          ranch: "#1F5E3B",
          "ranch-dark": "#16452B",
          amber: "#B45309",
          "amber-soft": "#FEF3C7",
          danger: "#B91C1C",
          "danger-soft": "#FEE2E2"
        }
      }
    }
  },
  plugins: []
};
