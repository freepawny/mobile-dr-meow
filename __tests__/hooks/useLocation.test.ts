import { renderHook, waitFor } from '@testing-library/react-native';
import { PermissionStatus } from 'expo';
import * as Location from 'expo-location';
import { AppState } from 'react-native';
import { DEFAULT_FALLBACK_COORDS } from '@/constants/businessRules';
import { useLocation } from '@/hooks/useLocation';

jest.mock('expo-location', () => ({
  Accuracy: { Balanced: 'balanced' },
  requestForegroundPermissionsAsync: jest.fn(),
  getCurrentPositionAsync: jest.fn(),
}));

describe('useLocation', () => {
  const appStateDescriptor = Object.getOwnPropertyDescriptor(AppState, 'currentState');

  beforeEach(() => {
    jest.clearAllMocks();
    Object.defineProperty(AppState, 'currentState', {
      configurable: true,
      value: 'active',
    });
  });

  afterEach(() => {
    if (appStateDescriptor) {
      Object.defineProperty(AppState, 'currentState', appStateDescriptor);
    }
  });

  it('uses the Malang fallback when foreground location permission is denied', async () => {
    jest.mocked(Location.requestForegroundPermissionsAsync).mockResolvedValue({
      granted: false,
      canAskAgain: false,
      expires: 'never',
      status: PermissionStatus.DENIED,
    });

    const { result } = await renderHook(() => useLocation('sukun'));

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    expect(result.current.location).toEqual(DEFAULT_FALLBACK_COORDS);
    expect(result.current.coordinates).toEqual(DEFAULT_FALLBACK_COORDS);
    expect(result.current.isFallback).toBe(true);
    expect(result.current.errorMessage).toContain('Izin lokasi tidak tersedia');
    expect(Location.getCurrentPositionAsync).not.toHaveBeenCalled();
  });

  it('uses a valid GPS position when permission is granted', async () => {
    jest.mocked(Location.requestForegroundPermissionsAsync).mockResolvedValue({
      granted: true,
      canAskAgain: true,
      expires: 'never',
      status: PermissionStatus.GRANTED,
    });
    jest.mocked(Location.getCurrentPositionAsync).mockResolvedValue({
      coords: {
        latitude: -7.99,
        longitude: 112.62,
        altitude: null,
        accuracy: 5,
        altitudeAccuracy: null,
        heading: null,
        speed: null,
      },
      timestamp: 1,
    });

    const { result } = await renderHook(() => useLocation('sukun'));

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    expect(result.current.location).toEqual({
      latitude: -7.99,
      longitude: 112.62,
    });
    expect(result.current.isFallback).toBe(false);
    expect(result.current.errorMessage).toBeNull();
    expect(Location.getCurrentPositionAsync).toHaveBeenCalledWith({
      accuracy: Location.Accuracy.Balanced,
    });
  });

  it('calculates the expected delivery fee for each simulated LBS zone', async () => {
    const expectedFees = [
      ['zona_1', 5000],
      ['zona_2', 10000],
      ['zona_3', 15000],
      ['zona_4', 22500],
    ] as const;

    for (const [simulationId, deliveryFee] of expectedFees) {
      const { result } = await renderHook(() => useLocation('sukun', simulationId));
      expect(result.current.deliveryFee).toBe(deliveryFee);
      expect(result.current.isFallback).toBe(true);
      expect(result.current.isLoading).toBe(false);
    }

    expect(Location.requestForegroundPermissionsAsync).not.toHaveBeenCalled();
  });

  it('falls back to branch coordinates when getCurrentPositionAsync throws an error', async () => {
    const warnSpy = jest.spyOn(console, 'warn').mockImplementation(() => {});
    jest
      .mocked(Location.requestForegroundPermissionsAsync)
      .mockResolvedValue({
        granted: true,
        canAskAgain: true,
        expires: 'never',
        status: PermissionStatus.GRANTED,
      });
    jest
      .mocked(Location.getCurrentPositionAsync)
      .mockRejectedValueOnce(new Error('GPS provider unavailable'));

    const { result } = await renderHook(() => useLocation('pakis'));

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });
    warnSpy.mockRestore();

    expect(result.current.isFallback).toBe(true);
    expect(result.current.location).not.toBeNull();
    expect(result.current.errorMessage).toBeTruthy();
  });
});
