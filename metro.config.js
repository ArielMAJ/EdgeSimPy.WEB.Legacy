const { getDefaultConfig } = require("expo/metro-config");

const config = getDefaultConfig(__dirname);
// Ruff, which checks the code of algorithms in the browser
config.resolver.assetExts.push("wasm");

module.exports = config;
