import type { Config } from "tailwindcss";
export default {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: { extend: { colors: { sp: "#1DB954", base: "#121212", card: "#181818", hover: "#282828" } } },
  plugins: [],
} satisfies Config;
