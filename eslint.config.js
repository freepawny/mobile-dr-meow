// https://docs.expo.dev/guides/using-eslint/
const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');

const RESTRICTED_IO_IMPORTS = [
  {
    name: '@react-native-async-storage/async-storage',
    message: 'Gunakan wrapper src/services/storageService.ts (via hooks/contexts), bukan langsung di UI.',
  },
  {
    name: 'expo-secure-store',
    message: 'Gunakan src/services/secureStorage.ts (via AuthContext), bukan langsung di UI.',
  },
  {
    name: 'expo-location',
    message: 'Bungkus akses lokasi di src/hooks/ (mis. useLocation.ts), bukan langsung di UI.',
  },
  {
    name: 'expo-sensors',
    message: 'Bungkus akses sensor di src/hooks/ (mis. useDeviceStability.ts), bukan langsung di UI.',
  },
  {
    name: 'expo-notifications',
    message: 'Bungkus notifikasi di src/services/notificationService.ts, bukan langsung di UI.',
  },
  {
    name: '@supabase/supabase-js',
    message: 'Bungkus akses Supabase di src/services/supabaseClient.ts, bukan langsung di UI.',
  },
];

module.exports = defineConfig([
  expoConfig,
  {
    ignores: ['dist/*', 'docs/*'],
    settings: {
      'import/resolver': {
        typescript: {
          alwaysTryTypes: true,
          project: './tsconfig.json',
        },
      },
    },
  },
  {
    files: ['src/**/*.{ts,tsx}'],
    rules: {
      'no-empty': ['error', { allowEmptyCatch: false }],
      '@typescript-eslint/no-explicit-any': 'error',
    },
  },
  {
    files: ['src/app/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          paths: [
            ...RESTRICTED_IO_IMPORTS,
            {
              name: 'expo-camera',
              message: 'Isolasi modul kamera di komponen modal khusus (CameraCaptureModal), bukan langsung di screen.',
            },
          ],
        },
      ],
    },
  },
  {
    files: ['src/components/**/*.{ts,tsx}'],
    ignores: ['src/components/common/CameraCaptureModal.tsx'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          paths: [
            ...RESTRICTED_IO_IMPORTS,
            {
              name: 'expo-camera',
              message: 'Gunakan expo-camera hanya di src/components/common/CameraCaptureModal.tsx.',
            },
          ],
        },
      ],
    },
  },
  {
    files: ['src/components/common/CameraCaptureModal.tsx'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          paths: RESTRICTED_IO_IMPORTS,
        },
      ],
    },
  },
  {
    files: ['src/utils/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          paths: [
            { name: 'react', message: 'src/utils/ harus berisi pure functions tanpa React.' },
            { name: 'react-native', message: 'src/utils/ harus berisi pure functions tanpa React Native.' },
            ...RESTRICTED_IO_IMPORTS,
          ],
        },
      ],
    },
  },
]);
