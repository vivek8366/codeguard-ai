import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        ink: "#14181F",
        mist: "#F3F5F7",
        line: "#DDE2E8",
        accent: "#2F4BFF",
        crit: "#C4261D",
        high: "#D9570B",
        med: "#B8860B",
        low: "#5B6B7F",
        good: "#1B8A5A",
      },
      fontFamily: {
        sans: ["var(--font-sans)", "system-ui", "sans-serif"],
        mono: ["var(--font-mono)", "ui-monospace", "monospace"],
      },
    },
  },
  plugins: [],
};
export default config;
