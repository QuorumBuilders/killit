const plugin = require("tailwindcss/plugin");
const { light, dark, brand } = require("./constants/theme-colors.json");

const themeVariables = (colors) => Object.fromEntries(
  Object.entries(colors).map(([name, color]) => [`--${name}`, color]),
);

/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./app/**/*.{ts,tsx}",
    "./components/**/*.{ts,tsx}",
    "./features/**/*.{ts,tsx}",
  ],
  darkMode: "class",
  presets: [require("nativewind/preset")],
  theme: {
    extend: {
      fontFamily: { display: ["SoraBold"], body: ["DMSans"], label: ["DMSansSemiBold"] },
      colors: {
        ...Object.fromEntries(Object.keys(light).map((name) => [name, `var(--${name})`])),
        brand,
      },
    },
  },
  plugins: [
    plugin(({ addBase }) => addBase({
      ":root": themeVariables(light),
      ".dark:root": themeVariables(dark),
    })),
  ],
};
