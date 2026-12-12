/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        navy: {
          850: "#142E45",
          900: "#10243A",
          950: "#0B1929",
        },
        teal: {
          500: "#14B8A6",
          600: "#0D9488",
          700: "#0F766E",
          800: "#115E59",
        },
        slate: {
          850: "#15202E",
        }
      },
      fontFamily: {
        sans: ["'DM Sans'", "Inter", "-apple-system", "BlinkMacSystemFont", "sans-serif"],
        display: ["Manrope", "'DM Sans'", "sans-serif"],
      },
    },
  },
  plugins: [],
}
