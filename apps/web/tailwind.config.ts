import type { Config } from "tailwindcss";

// The values come from the admin panel (Site Settings) as CSS variables set in layout.tsx.
const color = (name: string) => `rgb(var(--vk-${name}) / <alpha-value>)`;

export default {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        varkaya: {
          primary: color("primary"),
          cream: color("background"),
          dark: color("dark"),
          gold: color("gold"),
          green: color("green"),
          text: color("text"),
          "text-light": color("textLight"),
        },
      },
      opacity: { 3: "0.03", 6: "0.06" },
      fontFamily: {
        heading: ["var(--vk-font-heading)", "Georgia", "serif"],
        body: ["var(--vk-font-body)", "system-ui", "sans-serif"],
      },
    },
  },
  plugins: [],
} satisfies Config;
