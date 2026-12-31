export default ({ config }) => ({
  ...config,

  name: "EMPLOY",
  slug: "employ",
  version: "1.0.0",
  orientation: "portrait",
  userInterfaceStyle: "light",

  android: {
    ...config.android,
    package: "com.jitendra.hrms",
    versionCode: 1,
  },

  ios: {
    ...config.ios,
    bundleIdentifier: "com.jitendra.hrms",
  },

  plugins: [
    ...(config.plugins || []),
    "./plugins/withWorkManagerProguard",
    "@maplibre/maplibre-react-native",
    "expo-router",
  ],

  experiments: {
    ...config.experiments,
    typedRoutes: true,
  },
});