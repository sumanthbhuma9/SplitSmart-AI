/** @type {import('tailwindcss').Config} */
export default {
  darkMode: "class",
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Inter"', "ui-sans-serif", "system-ui", "sans-serif"],
        display: ['"Space Grotesk"', '"Inter"', "sans-serif"],
      },
      colors: {
        ink: {
          50: "#f6f7fb",
          100: "#eceef5",
          200: "#d6dae8",
          300: "#b0b7cd",
          400: "#7d86a3",
          500: "#525c7a",
          600: "#3a4260",
          700: "#272d45",
          800: "#181c30",
          900: "#0d101f",
          950: "#06070f",
        },
        brand: {
          50: "#eef0ff",
          100: "#dde1ff",
          200: "#b9c1ff",
          300: "#8d97ff",
          400: "#6b73ff",
          500: "#5b5cf6",
          600: "#4a3fe0",
          700: "#3a30b8",
          800: "#2a2480",
          900: "#191555",
        },
        mint: {
          400: "#22d3ee",
          500: "#06b6d4",
        },
        success: "#16a34a",
        danger: "#ef4444",
        warn: "#f59e0b",
      },
      boxShadow: {
        soft: "0 1px 2px rgba(16,24,40,.04), 0 8px 24px -8px rgba(16,24,40,.10)",
        glow: "0 10px 40px -10px rgba(91,92,246,.55)",
      },
      backgroundImage: {
        "gradient-brand": "linear-gradient(135deg,#5b5cf6 0%,#22d3ee 100%)",
        "gradient-mesh":
          "radial-gradient(60% 60% at 20% 10%, rgba(91,92,246,.18), transparent 60%), radial-gradient(50% 50% at 90% 0%, rgba(34,211,238,.15), transparent 60%), radial-gradient(40% 40% at 50% 100%, rgba(124,92,255,.18), transparent 60%)",
      },
      keyframes: {
        float: { "0%,100%": { transform: "translateY(0)" }, "50%": { transform: "translateY(-6px)" } },
        shimmer: { "0%": { backgroundPosition: "-200% 0" }, "100%": { backgroundPosition: "200% 0" } },
      },
      animation: {
        float: "float 6s ease-in-out infinite",
        shimmer: "shimmer 1.6s linear infinite",
      },
    },
  },
  plugins: [],
};
