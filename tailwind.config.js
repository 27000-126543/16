/** @type {import('tailwindcss').Config} */

export default {
  darkMode: "class",
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    container: {
      center: true,
    },
    extend: {
      colors: {
        brand: {
          deep: "#0A1628",
          navy: "#0B3D91",
          navy2: "#132337",
          cyan: "#00D4AA",
          cyan2: "#00E5BC",
          gold: "#F5A623",
          orange: "#FF5A5F",
          green: "#4CAF50",
          blue: "#3B82F6",
          red: "#EF4444",
          yellow: "#F59E0B",
        },
      },
      fontFamily: {
        sans: ['"Noto Sans SC"', "system-ui", "sans-serif"],
        mono: ['"JetBrains Mono"', "ui-monospace", "monospace"],
        display: ['"Playfair Display"', "serif"],
      },
      boxShadow: {
        glow: "0 0 20px rgba(0, 212, 170, 0.25)",
        "glow-lg": "0 0 40px rgba(0, 212, 170, 0.35)",
        "glow-gold": "0 0 20px rgba(245, 166, 35, 0.3)",
        "glow-orange": "0 0 20px rgba(255, 90, 95, 0.3)",
        card: "0 4px 24px rgba(0, 0, 0, 0.3)",
      },
      keyframes: {
        pulseGlow: {
          "0%, 100%": { opacity: "1", boxShadow: "0 0 12px rgba(0, 212, 170, 0.4)" },
          "50%": { opacity: "0.7", boxShadow: "0 0 28px rgba(0, 212, 170, 0.7)" },
        },
        shimmer: {
          "0%": { backgroundPosition: "-200% 0" },
          "100%": { backgroundPosition: "200% 0" },
        },
        floatUp: {
          "0%": { opacity: "0", transform: "translateY(16px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
        blink: {
          "0%, 100%": { opacity: "1" },
          "50%": { opacity: "0.3" },
        },
        ringExpand: {
          "0%": { boxShadow: "0 0 0 0 rgba(0, 212, 170, 0.6)" },
          "100%": { boxShadow: "0 0 0 16px rgba(0, 212, 170, 0)" },
        },
      },
      animation: {
        pulseGlow: "pulseGlow 2.4s ease-in-out infinite",
        shimmer: "shimmer 3s linear infinite",
        floatUp: "floatUp 0.5s ease-out both",
        blink: "blink 1.2s ease-in-out infinite",
        ringExpand: "ringExpand 1.8s ease-out infinite",
      },
      backgroundImage: {
        "grid-dark":
          "linear-gradient(rgba(0, 212, 170, 0.04) 1px, transparent 1px), linear-gradient(90deg, rgba(0, 212, 170, 0.04) 1px, transparent 1px)",
      },
    },
  },
  plugins: [],
};
