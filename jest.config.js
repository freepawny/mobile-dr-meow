const fs = require('fs');
const path = require('path');

const rootExpoModulesCore = path.join(__dirname, 'node_modules', 'expo-modules-core');
const nestedExpoModulesCore = path.join(
  __dirname,
  'node_modules',
  'expo',
  'node_modules',
  'expo-modules-core'
);

const expoModulesCoreMapper =
  !fs.existsSync(rootExpoModulesCore) && fs.existsSync(nestedExpoModulesCore)
    ? {
        '^expo-modules-core$': '<rootDir>/node_modules/expo/node_modules/expo-modules-core',
        '^expo-modules-core/(.*)$':
          '<rootDir>/node_modules/expo/node_modules/expo-modules-core/$1',
      }
    : {};

/** @type {import('jest').Config} */
module.exports = {
  preset: 'jest-expo',
  setupFilesAfterEnv: ['<rootDir>/jest.setup.ts'],
  moduleNameMapper: {
    '^@/(.*)$': '<rootDir>/src/$1',
    ...expoModulesCoreMapper,
  },
  testPathIgnorePatterns: ['/node_modules/', '/dist/', '/.expo/'],
  transformIgnorePatterns: [
    'node_modules/(?!((jest-)?react-native|@react-native(-community)?)|expo(nent)?|@expo(nent)?/.*|@expo-google-fonts/.*|react-navigation|@react-navigation/.*|@sentry/react-native|native-base|react-native-svg|@supabase/.*)',
  ],
};
