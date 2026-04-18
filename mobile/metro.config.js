const { getDefaultConfig } = require('expo/metro-config');
const path = require('path');

// Mobile package root
const projectRoot = __dirname;
// npm workspaces root (one level up)
const monorepoRoot = path.resolve(projectRoot, '..');

const config = getDefaultConfig(projectRoot);

// Watch only monorepo root-level node_modules, not backend folder
config.watchFolders = [path.resolve(monorepoRoot, 'node_modules')];

// Prefer mobile-local node_modules, fall back to monorepo root
config.resolver.nodeModulesPaths = [
  path.resolve(projectRoot, 'node_modules'),
  path.resolve(monorepoRoot, 'node_modules'),
];

// Exclude backend folder and .bin symlinks to avoid Windows EACCES errors
config.resolver.blockList = [
  /.*\\backend\\.*/,
  /.*\/backend\/.*/,
  /.*\/node_modules\/\.bin\/.*/,
  /.*\\node_modules\\\.bin\\.*/,
];

module.exports = config;
