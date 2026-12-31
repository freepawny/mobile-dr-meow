jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock')
);

jest.mock('expo-secure-store', () => {
  const store = new Map<string, string>();
  return {
    getItemAsync: jest.fn(async (key: string): Promise<string | null> => {
      return store.get(key) ?? null;
    }),
    setItemAsync: jest.fn(async (key: string, value: string): Promise<void> => {
      store.set(key, value);
    }),
    deleteItemAsync: jest.fn(async (key: string): Promise<void> => {
      store.delete(key);
    }),
  };
});

jest.mock('expo-asset', () => ({}));

jest.mock('expo-constants', () => ({
  __esModule: true,
  default: {
    expoConfig: {},
    experienceUrl: null,
    __unsafeNoWarnManifest2: null,
  },
  ExecutionEnvironment: {
    Bare: 'bare',
    Standalone: 'standalone',
    StoreClient: 'storeClient',
  },
  AppOwnership: {
    Expo: 'expo',
  },
}));

jest.mock('@expo/vector-icons', () => {
  const React = require('react');
  const { Text } = require('react-native');
  const MockIcon = (props: Record<string, unknown>) =>
    React.createElement(Text, {
      accessible: false,
      importantForAccessibility: 'no',
      testID: props.testID,
    });
  return {
    __esModule: true,
    Ionicons: MockIcon,
  };
});

jest.mock('expo-linear-gradient', () => {
  const React = require('react');
  const { View } = require('react-native');
  return {
    __esModule: true,
    LinearGradient: (props: Record<string, unknown>) =>
      React.createElement(View, { style: props.style, testID: props.testID }, props.children),
  };
});

jest.mock('react-native-svg', () => {
  const React = require('react');
  const { View } = require('react-native');
  const createMockSvgComponent = () => {
    const MockSvgNode = (props: Record<string, unknown>) =>
      React.createElement(View, { style: props.style, testID: props.testID }, props.children);
    return MockSvgNode;
  };
  return {
    __esModule: true,
    default: createMockSvgComponent(),
    Svg: createMockSvgComponent(),
    Path: createMockSvgComponent(),
    Circle: createMockSvgComponent(),
    Ellipse: createMockSvgComponent(),
    Rect: createMockSvgComponent(),
    Line: createMockSvgComponent(),
    Defs: createMockSvgComponent(),
    RadialGradient: createMockSvgComponent(),
    LinearGradient: createMockSvgComponent(),
    Stop: createMockSvgComponent(),
    G: createMockSvgComponent(),
  };
});
