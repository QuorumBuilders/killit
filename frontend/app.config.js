module.exports = ({ config }) => ({
  ...config,
  plugins: [
    ...config.plugins,
    "expo-secure-store",
    "expo-font",
    ["expo-splash-screen", {
      image: "./assets/2x/splash-screen-light.png",
      backgroundColor: "#ffffff",
      resizeMode: "contain",
      dark: {
        image: "./assets/2x/splash-screen-dark.png",
        backgroundColor: "#010d25",
      },
      android: { imageWidth: 172 },
      ios: { enableFullScreenImage_legacy: true },
    }],
  ],
});
