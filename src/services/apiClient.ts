/**
 * @file HTTP REST client dengan AbortController timeout 10 detik, bounded retry GET, dan pemetaan error.
 * @layer Services
 */

import { API_CONFIG } from '@/constants/config';
import { clearSession, getSession } from '@/services/secureStorage';
import { getSupabaseEnv } from '@/services/supabaseClient';
import type { ApiError, ApiResponse } from '@/types';

/** Metode HTTP yang didukung oleh API client DR. MEOWW. */
export type HttpMethod = 'GET' | 'POST' | 'PATCH' | 'DELETE';

/** Opsi konfigurasi untuk pemanggilan endpoint REST melalui apiRequest. */
export interface ApiRequestOptions<T> {
  method?: HttpMethod;
  body?: unknown;
  headers?: Record<string, string>;
  requiresAuth?: boolean;
  accessToken?: string;
  signal?: AbortSignal;
  parse?: (raw: unknown) => T | null;
}

let unauthorizedHandler: (() => void) | null = null;

/**
 * Mendaftarkan callback global saat API menerima HTTP 401 untuk mereset state AuthContext.
 * @param handler Fungsi callback tanpa argumen atau null untuk melepas listener.
 */
export function setUnauthorizedHandler(handler: (() => void) | null): void {
  unauthorizedHandler = handler;
}

/**
 * Memetakan kode status HTTP ke objek ApiError yang aman dan ramah pengguna.
 * @param status Kode status HTTP dari server.
 * @returns Objek ApiError terstruktur.
 */
function mapHttpStatusToError(status: number): ApiError {
  if (status === 400) {
    return {
      code: 'HTTP_400',
      status,
      message: 'Data tidak valid, periksa kembali isian Anda.',
      retryable: false,
    };
  }
  if (status === 401) {
    return {
      code: 'HTTP_401',
      status,
      message: 'Sesi berakhir atau tidak sah. Silakan masuk kembali.',
      retryable: false,
    };
  }
  if (status === 403) {
    return {
      code: 'HTTP_403',
      status,
      message: 'Akun tidak berwenang untuk cabang atau aksi ini.',
      retryable: false,
    };
  }
  if (status === 404) {
    return {
      code: 'HTTP_404',
      status,
      message: 'Kode booking atau tugas tidak ditemukan.',
      retryable: false,
    };
  }
  if (status === 408) {
    return {
      code: 'HTTP_408',
      status,
      message: 'Koneksi lambat (timeout 10 detik). Silakan coba lagi.',
      retryable: true,
    };
  }
  if (status === 429) {
    return {
      code: 'HTTP_429',
      status,
      message: 'Terlalu banyak permintaan, tunggu sebentar.',
      retryable: true,
    };
  }
  if (status >= 500) {
    return {
      code: `HTTP_${status}`,
      status,
      message: 'Layanan sedang mengalami gangguan sementara.',
      retryable: true,
    };
  }
  return {
    code: `HTTP_${status}`,
    status,
    message: 'Permintaan tidak dapat diproses oleh server.',
    retryable: false,
  };
}

/**
 * Menunggu jeda retry dengan mendukung pembatalan instan lewat AbortSignal.
 * @param delayMs Durasi tunggu dalam milidetik.
 * @param signal AbortSignal opsional dari pemanggil.
 * @returns True jika jeda selesai normal, false jika dibatalkan lebih awal.
 */
function waitWithAbort(delayMs: number, signal?: AbortSignal): Promise<boolean> {
  if (signal?.aborted) {
    return Promise.resolve(false);
  }
  return new Promise((resolve) => {
    const onAbort = () => {
      clearTimeout(timer);
      signal?.removeEventListener('abort', onAbort);
      resolve(false);
    };
    const timer = setTimeout(() => {
      signal?.removeEventListener('abort', onAbort);
      resolve(true);
    }, delayMs);
    signal?.addEventListener('abort', onAbort, { once: true });
  });
}

/**
 * Menyusun header aman untuk permintaan Supabase REST/Auth/Storage.
 * @param anonKey Anon key publik proyek Supabase.
 * @param bearerToken Token akses atau anon key untuk header Authorization.
 * @param hasBody Penanda apakah request membawa body JSON.
 * @param customHeaders Header tambahan opsional.
 * @returns Record header HTTP siap kirim.
 */
function buildRequestHeaders(
  anonKey: string,
  bearerToken: string,
  hasBody: boolean,
  customHeaders?: Record<string, string>
): Record<string, string> {
  const baseHeaders: Record<string, string> = {
    apikey: anonKey,
    Authorization: `Bearer ${bearerToken}`,
    Accept: 'application/json',
  };
  if (hasBody) {
    baseHeaders['Content-Type'] = 'application/json';
  }
  return {
    ...baseHeaders,
    ...customHeaders,
  };
}

/**
 * Menjalankan permintaan HTTP REST dengan timeout 10 detik, bounded retry khusus GET, dan error mapping.
 * @param path Jalur endpoint relatif terhadap URL Supabase (mis. /rest/v1/bookings).
 * @param options Konfigurasi metode, body, otorisasi, signal, dan parser respons.
 * @returns ApiResponse berisi data tervalidasi atau objek ApiError terstruktur.
 */
export async function apiRequest<T>(
  path: string,
  options?: ApiRequestOptions<T>
): Promise<ApiResponse<T>> {
  const env = getSupabaseEnv();
  if (!env.isConfigured) {
    return {
      ok: false,
      error: {
        code: 'CONFIG_ERROR',
        message: 'Konfigurasi server belum diatur pada file .env.',
        retryable: false,
      },
    };
  }

  const method: HttpMethod = options?.method ?? 'GET';
  const isAuthenticatedCall = Boolean(options?.requiresAuth || options?.accessToken);

  let bearerToken = env.anonKey;
  if (options?.accessToken) {
    bearerToken = options.accessToken;
  } else if (options?.requiresAuth) {
    const storedSession = await getSession();
    if (!storedSession?.accessToken) {
      return {
        ok: false,
        error: {
          code: 'HTTP_401',
          status: 401,
          message: 'Sesi autentikasi tidak ditemukan. Silakan login kembali.',
          retryable: false,
        },
      };
    }
    bearerToken = storedSession.accessToken;
  }

  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  const requestUrl = `${env.url}${normalizedPath}`;
  const hasBody = options?.body !== undefined;
  const serializedBody = hasBody ? JSON.stringify(options.body) : undefined;
  const headers = buildRequestHeaders(env.anonKey, bearerToken, hasBody, options?.headers);
  const maxRetries = method === 'GET' ? API_CONFIG.MAX_GET_RETRIES : 0;

  let lastError: ApiError = {
    code: 'NETWORK_ERROR',
    message: 'Tidak dapat terhubung ke server.',
    retryable: true,
  };

  for (let attempt = 0; attempt <= maxRetries; attempt += 1) {
    if (options?.signal?.aborted) {
      return {
        ok: false,
        error: {
          code: 'REQUEST_ABORTED',
          message: 'Permintaan dibatalkan.',
          retryable: false,
        },
      };
    }

    const attemptController = new AbortController();
    let didTimeout = false;

    const onCallerAbort = () => {
      attemptController.abort();
    };
    options?.signal?.addEventListener('abort', onCallerAbort, { once: true });

    const timeoutHandle = setTimeout(() => {
      didTimeout = true;
      attemptController.abort();
    }, API_CONFIG.TIMEOUT_MS);

    try {
      const response = await fetch(requestUrl, {
        method,
        headers,
        body: serializedBody,
        signal: attemptController.signal,
      });

      if (!response.ok) {
        lastError = mapHttpStatusToError(response.status);
        if (response.status === 401 && isAuthenticatedCall) {
          await clearSession();
          unauthorizedHandler?.();
          return { ok: false, error: lastError };
        }
        if (lastError.retryable && attempt < maxRetries) {
          const delayMs = API_CONFIG.RETRY_DELAYS_MS[attempt] ?? 1500;
          const completedWait = await waitWithAbort(delayMs, options?.signal);
          if (!completedWait) {
            return {
              ok: false,
              error: {
                code: 'REQUEST_ABORTED',
                message: 'Permintaan dibatalkan.',
                retryable: false,
              },
            };
          }
          continue;
        }
        return { ok: false, error: lastError };
      }

      const rawText = await response.text();
      let parsedJson: unknown = null;
      if (rawText.trim().length > 0) {
        try {
          parsedJson = JSON.parse(rawText) as unknown;
        } catch (parseError) {
          const detail = parseError instanceof Error ? parseError.message : 'Format JSON rusak';
          console.error('[apiClient.apiRequest]', `${method} ${normalizedPath} parse gagal: ${detail}`);
          return {
            ok: false,
            error: {
              code: 'INVALID_PAYLOAD',
              message: 'Format respons server tidak valid.',
              retryable: false,
            },
          };
        }
      }

      if (options?.parse) {
        const validated = options.parse(parsedJson);
        if (validated === null) {
          return {
            ok: false,
            error: {
              code: 'INVALID_PAYLOAD',
              message: 'Struktur data server tidak sesuai kontrak.',
              retryable: false,
            },
          };
        }
        return { ok: true, data: validated };
      }

      return { ok: true, data: parsedJson as T };
    } catch (error) {
      if (options?.signal?.aborted) {
        return {
          ok: false,
          error: {
            code: 'REQUEST_ABORTED',
            message: 'Permintaan dibatalkan.',
            retryable: false,
          },
        };
      }

      const errorText = error instanceof Error ? error.message : 'Gangguan jaringan';
      if (didTimeout) {
        console.warn('[apiClient.apiRequest]', `Timeout ${method} ${normalizedPath}`);
        lastError = {
          code: 'TIMEOUT',
          status: 408,
          message: 'Koneksi lambat (timeout 10 detik). Silakan coba lagi.',
          retryable: true,
        };
      } else {
        console.error('[apiClient.apiRequest]', `${method} ${normalizedPath}: ${errorText}`);
        lastError = {
          code: 'NETWORK_ERROR',
          message: 'Tidak dapat terhubung ke server. Periksa koneksi internet Anda.',
          retryable: true,
        };
      }

      if (attempt < maxRetries && lastError.retryable) {
        const delayMs = API_CONFIG.RETRY_DELAYS_MS[attempt] ?? 1500;
        const completedWait = await waitWithAbort(delayMs, options?.signal);
        if (!completedWait) {
          return {
            ok: false,
            error: {
              code: 'REQUEST_ABORTED',
              message: 'Permintaan dibatalkan.',
              retryable: false,
            },
          };
        }
        continue;
      }

      return { ok: false, error: lastError };
    } finally {
      clearTimeout(timeoutHandle);
      options?.signal?.removeEventListener('abort', onCallerAbort);
    }
  }

  return { ok: false, error: lastError };
}

/**
 * Menjalankan permintaan HTTP GET (mendukung bounded retry hingga 2x).
 * @param path Jalur endpoint REST.
 * @param options Opsi permintaan selain method.
 * @returns ApiResponse berisi hasil data GET.
 */
export function apiGet<T>(
  path: string,
  options?: Omit<ApiRequestOptions<T>, 'method' | 'body'>
): Promise<ApiResponse<T>> {
  return apiRequest<T>(path, { ...options, method: 'GET' });
}

/**
 * Menjalankan permintaan HTTP POST (tanpa auto-retry untuk mencegah duplikasi mutasi).
 * @param path Jalur endpoint REST atau RPC.
 * @param body Payload JSON yang akan dikirim.
 * @param options Opsi tambahan permintaan.
 * @returns ApiResponse berisi respons server.
 */
export function apiPost<T>(
  path: string,
  body: unknown,
  options?: Omit<ApiRequestOptions<T>, 'method' | 'body'>
): Promise<ApiResponse<T>> {
  return apiRequest<T>(path, { ...options, method: 'POST', body });
}

/**
 * Menjalankan permintaan HTTP PATCH (tanpa auto-retry untuk menjaga idempotensi).
 * @param path Jalur endpoint REST beserta filter query.
 * @param body Payload pembaruan sebagian.
 * @param options Opsi tambahan permintaan.
 * @returns ApiResponse berisi respons server.
 */
export function apiPatch<T>(
  path: string,
  body: unknown,
  options?: Omit<ApiRequestOptions<T>, 'method' | 'body'>
): Promise<ApiResponse<T>> {
  return apiRequest<T>(path, { ...options, method: 'PATCH', body });
}
