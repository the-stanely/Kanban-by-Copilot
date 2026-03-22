import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/app/**/*.{js,ts,jsx,tsx}", "./src/components/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        accent: "#ecad0a",
        primary: "#209dd7",
        secondary: "#753991",
        dark: "#032147",
        graytext: "#888888",
      },
    },
  },
  plugins: [],
};

export default config;
