const { light, dark } = require("./constants/theme-colors.json");

module.exports = ({ config }) => ({
  ...config,
  plugins: [
    ...config.plugins,
    "expo-secure-store",
    "expo-font",
    ["expo-splash-screen", {
      backgroundColor: light.background,
      dark: { backgroundColor: dark.background },
    }],
  ],
});
