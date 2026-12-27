/**
 * @file Unit tests untuk kontrak HTTP, retry/backoff, timeout, abort, dan handler 401 di apiClient.
 * @layer Tests
 */

import {
  apiGet,
  apiPatch,
  apiPost,
  setUnauthorizedHandler,
} from '@/services/apiClient';
import { API_CONFIG } from '@/constants/config';
import { clearSession, getSession } from '@/services/secureStorage';
import { getSupabaseEnv } from '@/services/supabaseClient';

jest.mock('@/services/secureStorage', () => ({
  clearSession: jest.fn(async () => true),
  getSession: jest.fn(async () => null),
}));

jest.mock('@/services/supabaseClient', () => ({
  getSupabaseEnv: jest.fn(() => ({
    url: 'https://test-project.supabase.co',
    anonKey: 'test-anon-key',
    isConfigured: true,
  })),
}));

const mockedClearSession = jest.mocked(clearSession);
const mockedGetSession = jest.mocked(getSession);
const mockedGetSupabaseEnv = jest.mocked(getSupabaseEnv);

describe('apiClient', () => {
  const originalFetchDescriptor = Object.getOwnPropertyDescriptor(globalThis, 'fetch');
  let fetchMock: jest.Mock;

  beforeEach(() => {
    jest.clearAllMocks();
    setUnauthorizedHandler(null);
    mockedGetSupabaseEnv.mockReturnValue({
      url: 'https://test-project.supabase.co',
      anonKey: 'test-anon-key',
      isConfigured: true,
    });
    mockedGetSession.mockResolvedValue(null);
    fetchMock = jest.fn();
    Object.defineProperty(globalThis, 'fetch', {
      value: fetchMock,
      writable: true,
      configurable: true,
    });
  });

  afterEach(() => {
    jest.useRealTimers();
    setUnauthorizedHandler(null);
    if (originalFetchDescriptor) {
      Object.defineProperty(globalThis, 'fetch', originalFetchDescriptor);
    }
  });

  it('mengirim header apikey + bearer token dari session dan mem-parse payload valid', async () => {
    mockedGetSession.mockResolvedValueOnce({
      accessToken: 'session-jwt-token',
      refreshToken: 'refresh-token',
      userId: 'user-1',
      role: 'driver',
      branchId: 'sukun',
      keepLoggedIn: true,
    });

    fetchMock.mockResolvedValueOnce({
      ok: true,
      status: 200,
      text: async () => JSON.stringify([{ id: '1', name: 'Mochi' }]),
    });

    const result = await apiGet<Array<{ id: string; name: string }>>('/rest/v1/bookings', {
      requiresAuth: true,
      parse: (raw) => (Array.isArray(raw) ? (raw as Array<{ id: string; name: string }>) : null),
    });

    expect(result).toEqual({
      ok: true,
      data: [{ id: '1', name: 'Mochi' }],
    });
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [calledUrl, calledInit] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(calledUrl).toBe('https://test-project.supabase.co/rest/v1/bookings');
    expect(calledInit.headers).toMatchObject({
      apikey: 'test-anon-key',
      Authorization: 'Bearer session-jwt-token',
    });
  });

  it('mengembalikan INVALID_PAYLOAD saat JSON rusak atau validator parse menolak struktur', async () => {
    fetchMock.mockResolvedValueOnce({
      ok: true,
      status: 200,
      text: async () => '{invalid-json',
    });

    const consoleSpy = jest.spyOn(console, 'error').mockImplementation(() => {});
    const malformedResult = await apiGet('/rest/v1/bookings', { requiresAuth: false });
    consoleSpy.mockRestore();

    expect(malformedResult.ok).toBe(false);
    if (!malformedResult.ok) {
      expect(malformedResult.error.code).toBe('INVALID_PAYLOAD');
    }

    fetchMock.mockResolvedValueOnce({
      ok: true,
      status: 200,
      text: async () => JSON.stringify({ unexpected: true }),
    });

    const rejectedSchema = await apiGet('/rest/v1/bookings', {
      requiresAuth: false,
      parse: () => null,
    });

    expect(rejectedSchema.ok).toBe(false);
    if (!rejectedSchema.ok) {
      expect(rejectedSchema.error.code).toBe('INVALID_PAYLOAD');
    }
  });

  it('melakukan retry GET maksimal API_CONFIG.MAX_GET_RETRIES kali pada HTTP 503 lalu berhasil', async () => {
    jest.useFakeTimers();

    fetchMock
      .mockResolvedValueOnce({ ok: false, status: 503, text: async () => '' })
      .mockResolvedValueOnce({ ok: false, status: 503, text: async () => '' })
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        text: async () => JSON.stringify({ ok: true }),
      });

    const pending = apiGet<{ ok: boolean }>('/rest/v1/bookings', { requiresAuth: false });
    await jest.advanceTimersByTimeAsync(API_CONFIG.RETRY_DELAYS_MS[0] + API_CONFIG.RETRY_DELAYS_MS[1] + 50);
    const result = await pending;

    expect(fetchMock).toHaveBeenCalledTimes(API_CONFIG.MAX_GET_RETRIES + 1);
    expect(result).toEqual({ ok: true, data: { ok: true } });
  });

  it('tidak melakukan retry pada POST maupun PATCH saat server mengembalikan HTTP 503', async () => {
    fetchMock.mockResolvedValue({ ok: false, status: 503, text: async () => '' });

    const postResult = await apiPost('/rest/v1/task_updates', { status: 'picked_up' }, { requiresAuth: false });
    expect(postResult.ok).toBe(false);
    expect(fetchMock).toHaveBeenCalledTimes(1);

    fetchMock.mockClear();
    const patchResult = await apiPatch('/rest/v1/bookings?id=eq.1', { status: 'done' }, { requiresAuth: false });
    expect(patchResult.ok).toBe(false);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('membersihkan sesi dan memanggil unauthorizedHandler saat API terautentikasi mengembalikan 401', async () => {
    const onUnauthorized = jest.fn();
    setUnauthorizedHandler(onUnauthorized);

    fetchMock.mockResolvedValueOnce({ ok: false, status: 401, text: async () => '' });

    const result = await apiGet('/rest/v1/bookings', { accessToken: 'expired-jwt' });

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error.status).toBe(401);
    }
    expect(mockedClearSession).toHaveBeenCalledTimes(1);
    expect(onUnauthorized).toHaveBeenCalledTimes(1);
  });

  it('mengembalikan REQUEST_ABORTED jika signal sudah di-abort sebelum request dimulai', async () => {
    const controller = new AbortController();
    controller.abort();

    const result = await apiGet('/rest/v1/bookings', {
      requiresAuth: false,
      signal: controller.signal,
    });

    expect(fetchMock).not.toHaveBeenCalled();
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error.code).toBe('REQUEST_ABORTED');
      expect(result.error.retryable).toBe(false);
    }
  });

  it('membatalkan request dan melaporkan error timeout saat melebihi API_CONFIG.TIMEOUT_MS', async () => {
    jest.useFakeTimers();
    const warnSpy = jest.spyOn(console, 'warn').mockImplementation(() => {});

    fetchMock.mockImplementation(
      (_url: string, init?: RequestInit) =>
        new Promise((_resolve, reject) => {
          init?.signal?.addEventListener('abort', () => {
            const abortError = new Error('The operation was aborted.');
            abortError.name = 'AbortError';
            reject(abortError);
          });
        })
    );

    const pending = apiPost('/rest/v1/bookings', { booking_code: 'DM-001' }, { requiresAuth: false });
    await jest.advanceTimersByTimeAsync(API_CONFIG.TIMEOUT_MS + 20);
    const result = await pending;
    warnSpy.mockRestore();

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error.code).toBe('TIMEOUT');
      expect(result.error.retryable).toBe(true);
    }
  });
});
