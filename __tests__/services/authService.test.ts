/**
 * @file Unit tests untuk login internal, validasi cabang/profil, recovery timeout (BUG-T4-05), dan revalidasi sesi.
 * @layer Tests
 */

import {
  revalidateActiveSession,
  revalidateColdStartSession,
  signInInternal,
  signOutInternal,
} from '@/services/authService';
import { apiGet } from '@/services/apiClient';
import { clearSession, getSession, saveSession } from '@/services/secureStorage';
import { isSupabaseConfigured, supabase } from '@/services/supabaseClient';

jest.mock('@/services/apiClient', () => ({
  apiGet: jest.fn(),
}));

jest.mock('@/services/secureStorage', () => ({
  clearSession: jest.fn(async () => true),
  getSession: jest.fn(async () => null),
  saveSession: jest.fn(async () => true),
}));

jest.mock('@/services/supabaseClient', () => ({
  isSupabaseConfigured: jest.fn(() => true),
  supabase: {
    auth: {
      signInWithPassword: jest.fn(),
      signOut: jest.fn(async () => ({ error: null })),
      setSession: jest.fn(),
      getSession: jest.fn(),
    },
  },
}));

const mockedApiGet = jest.mocked(apiGet);
const mockedClearSession = jest.mocked(clearSession);
const mockedGetSession = jest.mocked(getSession);
const mockedSaveSession = jest.mocked(saveSession);
const mockedIsSupabaseConfigured = jest.mocked(isSupabaseConfigured);
const mockedSignInWithPassword = jest.mocked(supabase.auth.signInWithPassword);
const mockedSignOut = jest.mocked(supabase.auth.signOut);
const mockedSetSession = jest.mocked(supabase.auth.setSession);
const mockedSupabaseGetSession = jest.mocked(supabase.auth.getSession);

describe('authService', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockedIsSupabaseConfigured.mockReturnValue(true);
    mockedClearSession.mockResolvedValue(true);
    mockedSaveSession.mockResolvedValue(true);
    mockedSignOut.mockResolvedValue({ error: null });
  });

  it('menolak email atau password kosong sebelum memanggil Supabase', async () => {
    const result = await signInInternal({
      email: '   ',
      password: '',
      selectedBranchId: 'sukun',
      keepLoggedIn: true,
    });

    expect(result.ok).toBe(false);
    expect(mockedSignInWithPassword).not.toHaveBeenCalled();
  });

  it('memetakan AbortError / timeout jaringan ke NETWORK_ERROR yang retryable (BUG-T4-05)', async () => {
    const warnSpy = jest.spyOn(console, 'warn').mockImplementation(() => {});
    mockedSignInWithPassword.mockResolvedValueOnce({
      data: { user: null, session: null },
      error: {
        name: 'AbortError',
        message: 'signal is aborted without reason',
        status: 500,
      } as never,
    });

    const result = await signInInternal({
      email: 'driver.sukun@drmeoww.id',
      password: 'secret-password',
      selectedBranchId: 'sukun',
      keepLoggedIn: true,
    });
    warnSpy.mockRestore();

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error.code).toBe('NETWORK_ERROR');
      expect(result.error.retryable).toBe(true);
    }
  });

  it('menolak login jika kredensial salah dari Supabase', async () => {
    const warnSpy = jest.spyOn(console, 'warn').mockImplementation(() => {});
    mockedSignInWithPassword.mockResolvedValueOnce({
      data: { user: null, session: null },
      error: {
        name: 'AuthApiError',
        message: 'Invalid login credentials',
        status: 400,
      } as never,
    });

    const result = await signInInternal({
      email: 'driver.sukun@drmeoww.id',
      password: 'wrong-password',
      selectedBranchId: 'sukun',
      keepLoggedIn: false,
    });
    warnSpy.mockRestore();

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error.code).toBe('INVALID_CREDENTIALS');
      expect(result.error.retryable).toBe(false);
    }
  });

  it('menolak login dan melakukan signOut jika cabang profil tidak cocok dengan cabang terpilih', async () => {
    mockedSignInWithPassword.mockResolvedValueOnce({
      data: {
        user: { id: 'user-driver-1' },
        session: { access_token: 'jwt-1', refresh_token: 'ref-1' },
      } as never,
      error: null,
    });

    mockedApiGet.mockResolvedValueOnce({
      ok: true,
      data: [
        {
          id: 'user-driver-1',
          full_name: 'Driver Pakis',
          role: 'driver',
          branch_id: 'pakis',
          is_active: true,
        },
      ],
    });

    const result = await signInInternal({
      email: 'driver.pakis@drmeoww.id',
      password: 'valid-password',
      selectedBranchId: 'sukun',
      keepLoggedIn: true,
    });

    expect(result.ok).toBe(false);
    expect(mockedSignOut).toHaveBeenCalledTimes(1);
    expect(mockedClearSession).toHaveBeenCalledTimes(1);
  });

  it('menyimpan sesi ke SecureStore dan mengembalikan AuthSession saat login driver valid', async () => {
    mockedSignInWithPassword.mockResolvedValueOnce({
      data: {
        user: { id: 'user-driver-sukun' },
        session: { access_token: 'jwt-valid', refresh_token: 'ref-valid' },
      } as never,
      error: null,
    });

    mockedApiGet.mockResolvedValueOnce({
      ok: true,
      data: [
        {
          id: 'user-driver-sukun',
          full_name: 'Budi Driver',
          role: 'driver',
          branch_id: 'sukun',
          is_active: true,
        },
      ],
    });

    const result = await signInInternal({
      email: 'DRIVER.SUKUN@DRMEOWW.ID ',
      password: 'valid-password',
      selectedBranchId: 'sukun',
      keepLoggedIn: true,
    });

    expect(result).toEqual({
      ok: true,
      data: {
        accessToken: 'jwt-valid',
        refreshToken: 'ref-valid',
        userId: 'user-driver-sukun',
        role: 'driver',
        branchId: 'sukun',
        keepLoggedIn: true,
      },
    });
    expect(mockedSaveSession).toHaveBeenCalledWith(
      expect.objectContaining({
        userId: 'user-driver-sukun',
        role: 'driver',
        branchId: 'sukun',
      })
    );
  });

  it('menghapus sesi pada cold start ketika keepLoggedIn bernilai false', async () => {
    mockedGetSession.mockResolvedValueOnce({
      accessToken: 'jwt-old',
      refreshToken: 'ref-old',
      userId: 'user-1',
      role: 'staff',
      branchId: 'pakis',
      keepLoggedIn: false,
    });

    const result = await revalidateColdStartSession();

    expect(result).toEqual({ ok: true, data: null });
    expect(mockedSignOut).toHaveBeenCalledTimes(1);
    expect(mockedClearSession).toHaveBeenCalledTimes(1);
    expect(mockedSetSession).not.toHaveBeenCalled();
  });

  it('memvalidasi ulang sesi cold start ketika keepLoggedIn bernilai true dan token masih aktif', async () => {
    mockedGetSession.mockResolvedValueOnce({
      accessToken: 'jwt-old',
      refreshToken: 'ref-old',
      userId: 'user-staff-1',
      role: 'staff',
      branchId: 'pakis',
      keepLoggedIn: true,
    });

    mockedSetSession.mockResolvedValueOnce({
      data: {
        user: { id: 'user-staff-1' },
        session: { access_token: 'jwt-refreshed', refresh_token: 'ref-refreshed' },
      } as never,
      error: null,
    });

    mockedApiGet.mockResolvedValueOnce({
      ok: true,
      data: [
        {
          id: 'user-staff-1',
          full_name: 'Staff Pakis',
          role: 'staff',
          branch_id: 'pakis',
          is_active: true,
        },
      ],
    });

    const result = await revalidateColdStartSession();

    expect(result).toEqual({
      ok: true,
      data: {
        accessToken: 'jwt-refreshed',
        refreshToken: 'ref-refreshed',
        userId: 'user-staff-1',
        role: 'staff',
        branchId: 'pakis',
        keepLoggedIn: true,
      },
    });
    expect(mockedSaveSession).toHaveBeenCalledTimes(1);
  });

  it('mengembalikan SESSION_EXPIRED dan membersihkan sesi jika setSession ditolak server', async () => {
    const warnSpy = jest.spyOn(console, 'warn').mockImplementation(() => {});
    mockedGetSession.mockResolvedValueOnce({
      accessToken: 'jwt-expired',
      refreshToken: 'ref-expired',
      userId: 'user-staff-1',
      role: 'staff',
      branchId: 'pakis',
      keepLoggedIn: true,
    });

    mockedSetSession.mockResolvedValueOnce({
      data: { user: null, session: null },
      error: { message: 'Invalid Refresh Token', status: 401 } as never,
    });

    const result = await revalidateColdStartSession();
    warnSpy.mockRestore();

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error.code).toBe('SESSION_EXPIRED');
    }
    expect(mockedClearSession).toHaveBeenCalledTimes(1);
  });

  it('memeriksa revalidateActiveSession dan signOutInternal', async () => {
    mockedGetSession.mockResolvedValueOnce({
      accessToken: 'jwt-active',
      refreshToken: 'ref-active',
      userId: 'user-driver-1',
      role: 'driver',
      branchId: 'sukun',
      keepLoggedIn: true,
    });
    mockedSupabaseGetSession.mockResolvedValueOnce({
      data: {
        session: {
          access_token: 'jwt-active',
          refresh_token: 'ref-active',
          user: { id: 'user-driver-1' },
        },
      } as never,
      error: null,
    });
    mockedApiGet.mockResolvedValueOnce({
      ok: true,
      data: [
        {
          id: 'user-driver-1',
          full_name: 'Driver Sukun',
          role: 'driver',
          branch_id: 'sukun',
          is_active: true,
        },
      ],
    });

    const activeResult = await revalidateActiveSession();
    expect(activeResult.ok).toBe(true);

    const signedOut = await signOutInternal();
    expect(signedOut).toBe(true);
    expect(mockedSignOut).toHaveBeenCalled();
    expect(mockedClearSession).toHaveBeenCalled();
  });
});
