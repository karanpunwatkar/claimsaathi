import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        brand: {
          50: "#eef4fb",
          100: "#d9e6f4",
          200: "#b6cde8",
          300: "#8aadd7",
          400: "#5a8ac2",
          500: "#3268a6",
          600: "#1f4f86",
          700: "#163e6c",
          800: "#0f3054",
          900: "#0a2340",
        },
      },
      boxShadow: {
        card: "0 1px 2px rgba(10, 35, 64, 0.06), 0 8px 24px rgba(10, 35, 64, 0.08)",
      },
    },
  },
  plugins: [],
};
export default config;
