/** @type {import('tailwindcss').Config} */
export default {
  darkMode: "class",
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        forest: { DEFAULT: "#0E2B22", light: "#143C2F", soft: "#1B4A38" },
        paper: "#F5F1E6",
        ink: "#1B1B16",
        gold: { DEFAULT: "#C99A43", light: "#E3C179", dark: "#A97E2E" },
        coral: "#C1502E",
        sage: "#4F7A5B",
      },
      fontFamily: {
        display: ["Fraunces", "serif"],
        body: ["Inter", "sans-serif"],
        mono: ["IBM Plex Mono", "monospace"],
      },
    },
  },
  plugins: [],
};
