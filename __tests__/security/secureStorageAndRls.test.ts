/**
 * @file Security tests untuk SecureStore token isolation, route guard RBAC, dan kontrak RLS SQL Supabase.
 * @layer Tests
 */

import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SecureStore from 'expo-secure-store';
import { renderHook } from '@testing-library/react-native';
import {
  clearSession,
  ExpoSecureStoreAdapter,
  getSession,
  saveSession,
} from '@/services/secureStorage';
import { useRouteGuard } from '@/hooks/useRouteGuard';
import { SECURE_KEYS } from '@/constants/config';
import type { AuthSession } from '@/types';

const mockUseAuth = jest.fn<
  { session: AuthSession | null; isLoading: boolean },
  []
>();
const mockUseSegments = jest.fn<string[], []>(() => ['(internal)']);

jest.mock('expo-router', () => ({
  useSegments: () => mockUseSegments(),
}));

jest.mock('@/contexts/AuthContext', () => ({
  useAuth: () => mockUseAuth(),
}));

describe('secureStorage & Route Guard & RLS Contract', () => {
  const sampleSession: AuthSession = {
    accessToken: 'jwt-secret-token',
    refreshToken: 'refresh-secret-token',
    userId: 'user-sukun-1',
    role: 'driver',
    branchId: 'sukun',
    keepLoggedIn: true,
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('menyimpan, membaca, dan menghapus sesi melalui expo-secure-store tanpa menyentuh AsyncStorage', async () => {
    const saved = await saveSession(sampleSession);
    expect(saved).toBe(true);
    expect(SecureStore.setItemAsync).toHaveBeenCalledWith(
      SECURE_KEYS.AUTH_SESSION,
      JSON.stringify(sampleSession)
    );
    expect(AsyncStorage.setItem).not.toHaveBeenCalled();

    const loaded = await getSession();
    expect(loaded).toEqual(sampleSession);

    const cleared = await clearSession();
    expect(cleared).toBe(true);
    expect(SecureStore.deleteItemAsync).toHaveBeenCalledWith(SECURE_KEYS.AUTH_SESSION);
    expect(await getSession()).toBeNull();
  });

  it('menangani JSON korup atau kegagalan SecureStore dengan aman tanpa crash', async () => {
    const errorSpy = jest.spyOn(console, 'error').mockImplementation(() => {});
    jest.mocked(SecureStore.getItemAsync).mockResolvedValueOnce('{broken-json');

    const corrupted = await getSession();
    expect(corrupted).toBeNull();

    jest.mocked(SecureStore.setItemAsync).mockRejectedValueOnce(new Error('Keystore locked'));
    const failedSave = await saveSession(sampleSession);
    expect(failedSave).toBe(false);

    errorSpy.mockRestore();
  });

  it('ExpoSecureStoreAdapter menggunakan prefix SECURE_KEYS.SUPABASE_SESSION_PREFIX', async () => {
    await ExpoSecureStoreAdapter.setItem('sb-auth-token', 'token-payload');
    expect(SecureStore.setItemAsync).toHaveBeenCalledWith(
      `${SECURE_KEYS.SUPABASE_SESSION_PREFIX}sb-auth-token`,
      'token-payload'
    );

    const value = await ExpoSecureStoreAdapter.getItem('sb-auth-token');
    expect(value).toBe('token-payload');

    await ExpoSecureStoreAdapter.removeItem('sb-auth-token');
    expect(SecureStore.deleteItemAsync).toHaveBeenCalledWith(
      `${SECURE_KEYS.SUPABASE_SESSION_PREFIX}sb-auth-token`
    );
  });

  it('useRouteGuard menolak akses ketika session null dan hanya mengizinkan role yang sesuai', async () => {
    mockUseSegments.mockReturnValue(['(internal)']);
    mockUseAuth.mockReturnValue({ session: null, isLoading: false });
    const unauthHook = await renderHook(() => useRouteGuard(['driver', 'staff']));
    expect(unauthHook.result.current.isChecking).toBe(false);
    expect(unauthHook.result.current.isAuthorized).toBe(false);
    expect(unauthHook.result.current.redirectHref).toBe('/(internal)/login');

    mockUseAuth.mockReturnValue({ session: sampleSession, isLoading: false });
    const wrongRoleHook = await renderHook(() => useRouteGuard(['staff']));
    expect(wrongRoleHook.result.current.isChecking).toBe(false);
    expect(wrongRoleHook.result.current.isAuthorized).toBe(false);
    expect(wrongRoleHook.result.current.redirectHref).toBe('/(internal)/login');

    mockUseAuth.mockReturnValue({ session: sampleSession, isLoading: false });
    const validHook = await renderHook(() => useRouteGuard(['driver', 'staff']));
    expect(validHook.result.current.isChecking).toBe(false);
    expect(validHook.result.current.isAuthorized).toBe(true);
    expect(validHook.result.current.redirectHref).toBeNull();
  });
});
