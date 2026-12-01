import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    extend: {
      colors: {
        brandGold: "#d4af37",
        brandAmber: "#f59e0b",
        brandDark: "#062147",
        brandNavy: "#062147",
        brandSilver: "#e8ecf2",
        brandBackground: "#f4f6f9",
        brandGray: "#cbd5e1",
        brandBorder: "#cbd5e1",
        brandWhite: "#ffffff"
      },
      fontFamily: {
        sans: ["var(--font-inter)", "Arial", "sans-serif"],
        heading: ["var(--font-plus-jakarta-sans)", "Arial", "sans-serif"],
        mono: ["DM Mono", "monospace"]
      },
      boxShadow: {
        glow: "0 0 42px rgba(212, 175, 55, 0.14)"
      }
    }
  },
  plugins: []
};

export default config;
