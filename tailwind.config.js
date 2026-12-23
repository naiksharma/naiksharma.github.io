/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      fontFamily: {
        display: ['"Bricolage Grotesque"', "sans-serif"],
        sans: ['"Inter Tight"', "system-ui", "sans-serif"],
      },
      // THEME (single source of truth — change only here)
      // Theme accent: #ff6a1f
      colors: {
        bg: "#0a0907",
        panel: "#12100c",
        ink: "#f1ebdd",
        mute: "#8f8a7d",
        accent: "#ff6a1f",
      },
    },
  },
  plugins: [],
};
