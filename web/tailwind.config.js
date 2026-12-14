/** @type {import('tailwindcss').Config} */
import animate from "tailwindcss-animate";

export default {
  darkMode: "class",
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      fontFamily: {
        sans: ["-apple-system", "BlinkMacSystemFont", "SF Pro Text", "SF Pro Display", "Poppins", "Segoe UI", "Helvetica Neue", "Arial", "sans-serif"],
        mono: ["SF Mono", "ui-monospace", "Menlo", "Consolas", "monospace"],
      },
      colors: {
        canvas: "#0a0a0b",
        panel: "#111113",
        raised: "#18181b",
        line: "rgba(255,255,255,0.08)",
        accent: { DEFAULT: "#0a84ff", soft: "rgba(10,132,255,0.16)" },
      },
      fontSize: { "2xs": ["11px", "14px"] },
    },
  },
  plugins: [animate],
};
