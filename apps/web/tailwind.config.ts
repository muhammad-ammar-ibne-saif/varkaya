import type { Config } from "tailwindcss";

export default {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        varkaya: {
          primary: "#7B2332",
          cream: "#FFFAF5",
          dark: "#1E0F0A",
          gold: "#B8956A",
          green: "#5B6B4A",
          text: "#4A3228",
          "text-light": "#6B5B54",
        },
      },
      fontFamily: {
        heading: ["Cormorant Garamond", "Georgia", "serif"],
        body: ["Inter", "system-ui", "sans-serif"],
      },
    },
  },
  plugins: [],
} satisfies Config;
