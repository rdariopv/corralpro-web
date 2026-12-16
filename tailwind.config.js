/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./src/**/*.{html,ts}"
  ],
  theme: {
    extend: {
      colors: {
        solar: {
          bg: "#FAF8F5",
          surface: "#FFFFFF",
          border: "#E5DEC9",
          ink: "#1E1D1A",
          muted: "#57534E",
          ranch: "#2D5A27",
          "ranch-dark": "#23471E",
          "ranch-light": "#E9F2E8",
          amber: "#6B4226",
          "amber-soft": "#F3ECE6",
          danger: "#C83E37",
          "danger-soft": "#FDECEC"
        },
        ranch: {
          bg: "#FAF8F5",
          surface: "#FFFFFF",
          border: "#E5DEC9",
          primary: "#2D5A27",
          "primary-hover": "#23471E",
          "primary-light": "#E9F2E8",
          secondary: "#6B4226",
          "secondary-dark": "#4A2C18",
          "secondary-light": "#F3ECE6",
          ink: "#1E1D1A",
          danger: "#C83E37"
        }
      },
      transitionTimingFunction: {
        "android-fragment": "cubic-bezier(0.2, 0.0, 0.0, 1.0)"
      }
    }
  },
  plugins: []
};
