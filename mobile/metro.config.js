const { getDefaultConfig } = require('expo/metro-config');
const path = require('path');

// Mobile package root
const projectRoot = __dirname;
// npm workspaces root (one level up)
const monorepoRoot = path.resolve(projectRoot, '..');

const config = getDefaultConfig(projectRoot);

// Let Metro watch the monorepo root so hoisted packages are resolved
config.watchFolders = [monorepoRoot];

// Prefer mobile-local node_modules, fall back to monorepo root
config.resolver.nodeModulesPaths = [
  path.resolve(projectRoot, 'node_modules'),
  path.resolve(monorepoRoot, 'node_modules'),
];

module.exports = config;
