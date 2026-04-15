module.exports = function (api) {
  api.cache(true);

  // babel-preset-expo is hoisted to the monorepo root node_modules while
  // expo-router lives in mobile/node_modules. The preset's hasModule() check
  // fails across these different locations, so expoRouterBabelPlugin never
  // gets added automatically. We load it explicitly to fix the resolution.
  const { expoRouterBabelPlugin } = require('babel-preset-expo/build/expo-router-plugin');

  return {
    presets: ['babel-preset-expo'],
    plugins: [
      expoRouterBabelPlugin,
      'react-native-reanimated/plugin', // Must be last
    ],
  };
};
