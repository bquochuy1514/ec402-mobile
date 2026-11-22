const { getDefaultConfig } = require("expo/metro-config");
const { withNativeWind } = require("nativewind/metro");

const config = getDefaultConfig(__dirname);

// Metro đọc global.css, chạy Tailwind để sinh style cho các class đang dùng
module.exports = withNativeWind(config, { input: "./src/global.css" });
