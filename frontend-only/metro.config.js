const { getDefaultConfig } = require('expo/metro-config');
const { createHash } = require('node:crypto');

const config = getDefaultConfig(__dirname);
// Expo inlines these values. Keep test and production transforms separate.
const scope = JSON.stringify([process.env.EXPO_PUBLIC_API_BASE, process.env.EXPO_PUBLIC_OFFLINE_MODE]);
config.cacheVersion += '-' + createHash('sha256').update(scope).digest('hex');
module.exports = config;
