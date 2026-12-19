import { act, renderHook, waitFor } from '@testing-library/react-native';
import { Accelerometer } from 'expo-sensors';
import { AppState, type AppStateStatus } from 'react-native';
import { SENSOR_CONFIG } from '@/constants/config';
import { useDeviceStability } from '@/hooks/useDeviceStability';

jest.mock('expo-sensors', () => ({
  Accelerometer: {
    addListener: jest.fn(),
    isAvailableAsync: jest.fn(),
    setUpdateInterval: jest.fn(),
  },
}));

describe('useDeviceStability', () => {
  const appStateDescriptor = Object.getOwnPropertyDescriptor(AppState, 'currentState');
  let appStateChangeListener: ((state: AppStateStatus) => void) | undefined;
  let removeAppStateListener: jest.Mock;
  let removeSensorListener: jest.Mock;

  beforeEach(() => {
    jest.clearAllMocks();
    appStateChangeListener = undefined;
    removeAppStateListener = jest.fn();
    removeSensorListener = jest.fn();
    Object.defineProperty(AppState, 'currentState', {
      configurable: true,
      value: 'active',
    });

    jest.spyOn(AppState, 'addEventListener').mockImplementation((_event, listener) => {
      appStateChangeListener = listener;
      return { remove: removeAppStateListener };
    });
    jest.mocked(Accelerometer.isAvailableAsync).mockResolvedValue(true);
    jest.mocked(Accelerometer.addListener).mockReturnValue({
      remove: removeSensorListener,
    });
  });

  afterEach(() => {
    jest.restoreAllMocks();
    if (appStateDescriptor) {
      Object.defineProperty(AppState, 'currentState', appStateDescriptor);
    }
  });

  it('sets the 200 ms interval and reflects stable and unstable readings', async () => {
    const { result } = await renderHook(() => useDeviceStability());

    await waitFor(() => {
      expect(Accelerometer.addListener).toHaveBeenCalledTimes(1);
    });
    expect(Accelerometer.setUpdateInterval).toHaveBeenCalledWith(
      SENSOR_CONFIG.UPDATE_INTERVAL_MS
    );
    expect(result.current.isAvailable).toBe(true);

    const onReading = jest.mocked(Accelerometer.addListener).mock.calls[0]?.[0];
    expect(onReading).toBeDefined();
    if (!onReading) {
      throw new Error('Accelerometer listener was not registered.');
    }

    await act(async () => {
      onReading({ x: 0, y: 0, z: 1, timestamp: 0 });
    });
    expect(result.current.isStable).toBe(true);
    expect(result.current.magnitudeDeviation).toBe(0);

    await act(async () => {
      onReading({ x: 0, y: 0, z: 0.8, timestamp: 0 });
    });
    expect(result.current.isStable).toBe(false);
    expect(result.current.magnitudeDeviation).toBeCloseTo(0.2);
  });

  it('reports an unavailable sensor and stops listeners when backgrounded or unmounted', async () => {
    jest.mocked(Accelerometer.isAvailableAsync).mockResolvedValue(false);

    const { result, unmount } = await renderHook(() => useDeviceStability());

    await waitFor(() => {
      expect(Accelerometer.isAvailableAsync).toHaveBeenCalled();
      expect(result.current.isAvailable).toBe(false);
      expect(result.current.errorMessage).toBeTruthy();
    });
    expect(removeSensorListener).not.toHaveBeenCalled();

    jest.mocked(Accelerometer.isAvailableAsync).mockResolvedValue(true);
    await act(async () => {
      appStateChangeListener?.('active');
    });
    await waitFor(() => {
      expect(Accelerometer.addListener).toHaveBeenCalledTimes(1);
    });

    await act(async () => {
      appStateChangeListener?.('background');
    });
    expect(removeSensorListener).toHaveBeenCalledTimes(1);

    await unmount();
    expect(removeAppStateListener).toHaveBeenCalledTimes(1);
  });

  it('does not start a sensor subscription when disabled', async () => {
    const { result } = await renderHook(() => useDeviceStability(false));

    expect(result.current.isStable).toBe(false);
    expect(result.current.isAvailable).toBe(false);
    expect(Accelerometer.isAvailableAsync).not.toHaveBeenCalled();
    expect(Accelerometer.addListener).not.toHaveBeenCalled();
    expect(AppState.addEventListener).not.toHaveBeenCalled();
  });

  it('cleans up active sensor and AppState listeners when unmounted mid-session', async () => {
    const { unmount } = await renderHook(() => useDeviceStability(true));

    await waitFor(() => {
      expect(Accelerometer.addListener).toHaveBeenCalledTimes(1);
    });

    await unmount();
    expect(removeSensorListener).toHaveBeenCalledTimes(1);
    expect(removeAppStateListener).toHaveBeenCalledTimes(1);
  });
});
