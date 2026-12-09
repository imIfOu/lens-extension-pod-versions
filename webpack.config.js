/**
 * Webpack build for the Pod Versions Lens extension.
 *
 * Two bundles, following the layout of the official Lens extension samples
 * (lensapp/lens-extension-samples) and the Lens extension docs
 * (https://api-docs.k8slens.dev/master/extensions/get-started/anatomy/):
 *   - dist/main.js     — main-process entry point (target electron-main)
 *   - dist/renderer.js — renderer-process entry point (target electron-renderer)
 *
 * React, React DOM, MobX and @k8slens/extensions are provided by the Lens
 * runtime itself and must stay external (mapped to the globals Lens
 * exposes), so the extension always uses the exact versions Lens ships
 * with instead of bundling duplicates.
 */
const path = require("path");

const externals = {
  "@k8slens/extensions": "var global.LensExtensions",
  mobx: "var global.Mobx",
  "mobx-react": "var global.MobxReact",
  react: "var global.React",
  "react-dom": "var global.ReactDOM",
  "react-router": "var global.ReactRouter",
  "react-router-dom": "var global.ReactRouterDom",
};

const baseConfig = {
  mode: "production",
  devtool: "source-map",
  module: {
    rules: [
      {
        test: /\.tsx?$/,
        loader: "ts-loader",
        exclude: /node_modules/,
        options: { transpileOnly: false },
      },
    ],
  },
  resolve: {
    extensions: [".tsx", ".ts", ".js"],
  },
  externals,
};

module.exports = [
  {
    ...baseConfig,
    name: "main",
    target: "electron-main",
    entry: "./main.ts",
    output: {
      path: path.resolve(__dirname, "dist"),
      filename: "main.js",
      libraryTarget: "commonjs2",
    },
  },
  {
    ...baseConfig,
    name: "renderer",
    target: "electron-renderer",
    entry: "./renderer.tsx",
    output: {
      path: path.resolve(__dirname, "dist"),
      filename: "renderer.js",
      libraryTarget: "commonjs2",
    },
  },
];
