module.exports = function (api) {
  api.cache(true);
  return {
    presets: [
      // jsxImportSource: cho phép viết className trên View, Text... của React Native
      ["babel-preset-expo", { jsxImportSource: "nativewind" }],
      "nativewind/babel",
    ],
  };
};
