/**
 * @file Layanan autentikasi portal internal (JWT Supabase, verifikasi profiles, dan validasi cold start).
 * @layer Services
 */

import { apiGet } from '@/services/apiClient';
import { clearSession, getSession, saveSession } from '@/services/secureStorage';
import { isSupabaseConfigured, supabase } from '@/services/supabaseClient';
import type { ApiResponse, AuthSession, BranchId, InternalRole } from '@/types';

/** Parameter input login portal internal Driver / Staf Klinik. */
export interface SignInParams {
  email: string;
  password: string;
  selectedBranchId: BranchId;
  keepLoggedIn: boolean;
}

interface ProfileRow {
  id: string;
  full_name: string | null;
  role: InternalRole;
  branch_id: BranchId;
  is_active: boolean;
}

/**
 * Memvalidasi respons array baris profil dari endpoint /rest/v1/profiles.
 * @param raw Data mentah JSON hasil fetch.
 * @returns Array ProfileRow yang valid atau null bila struktur tidak sesuai.
 */
function parseProfileList(raw: unknown): ProfileRow[] | null {
  if (!Array.isArray(raw)) {
    return null;
  }
  const rows: ProfileRow[] = [];
  for (const item of raw) {
    if (typeof item !== 'object' || item === null) {
      return null;
    }
    const candidate = item as Record<string, unknown>;
    const validRole = candidate.role === 'driver' || candidate.role === 'staff';
    const validBranch = candidate.branch_id === 'sukun' || candidate.branch_id === 'pakis';
    const validFullName =
      candidate.full_name === null ||
      candidate.full_name === undefined ||
      typeof candidate.full_name === 'string';

    if (
      typeof candidate.id !== 'string' ||
      !validFullName ||
      !validRole ||
      !validBranch ||
      typeof candidate.is_active !== 'boolean'
    ) {
      return null;
    }

    rows.push({
      id: candidate.id,
      full_name: typeof candidate.full_name === 'string' ? candidate.full_name : null,
      role: candidate.role as InternalRole,
      branch_id: candidate.branch_id as BranchId,
      is_active: candidate.is_active,
    });
  }
  return rows;
}

/**
 * Mengambil profil pengguna terverifikasi dari tabel profiles berdasarkan user ID.
 * @param userId UUID pengguna dari Supabase Auth.
 * @param accessToken Token JWT aktif untuk otorisasi RLS.
 * @param signal AbortSignal opsional untuk pembatalan request.
 * @returns ApiResponse berisi baris profil atau null jika belum terdaftar.
 */
async function fetchVerifiedProfile(
  userId: string,
  accessToken: string,
  signal?: AbortSignal
): Promise<ApiResponse<ProfileRow | null>> {
  const path =
    `/rest/v1/profiles?id=eq.${encodeURIComponent(userId)}` +
    '&select=id,full_name,role,branch_id,is_active';

  const result = await apiGet<ProfileRow[]>(path, {
    accessToken,
    signal,
    parse: parseProfileList,
  });

  if (!result.ok) {
    return result;
  }
  return { ok: true, data: result.data[0] ?? null };
}

/**
 * Memeriksa profil hasil query server terhadap status aktif dan cabang yang diharapkan.
 * @param profile Baris profil dari server atau null.
 * @param expectedBranchId Cabang operasional yang harus cocok.
 * @returns ApiResponse berisi ProfileRow valid atau error penolakan akses.
 */
function validateProfileAccess(
  profile: ProfileRow | null,
  expectedBranchId: BranchId
): ApiResponse<ProfileRow> {
  if (!profile) {
    return {
      ok: false,
      error: {
        code: 'PROFILE_NOT_FOUND',
        status: 403,
        message: 'Profil akun internal belum terdaftar di sistem.',
        retryable: false,
      },
    };
  }
  if (!profile.is_active) {
    return {
      ok: false,
      error: {
        code: 'ACCOUNT_INACTIVE',
        status: 403,
        message: 'Akun Anda tidak aktif. Silakan hubungi admin cabang.',
        retryable: false,
      },
    };
  }
  if (profile.branch_id !== expectedBranchId) {
    return {
      ok: false,
      error: {
        code: 'BRANCH_MISMATCH',
        status: 403,
        message: 'Akun ini tidak terdaftar untuk cabang yang dipilih.',
        retryable: false,
      },
    };
  }
  return { ok: true, data: profile };
}

/**
 * Mengakhiri sesi Supabase lokal dan menghapus seluruh data sesi dari SecureStore.
 * @returns True jika pembersihan SecureStore selesai tanpa error.
 */
export async function signOutInternal(): Promise<boolean> {
  try {
    await supabase.auth.signOut({ scope: 'local' });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Gagal menutup sesi auth';
    console.warn('[authService.signOutInternal]', message);
  }
  return clearSession();
}

/**
 * Mengautentikasi akun internal dengan email/kata sandi serta memverifikasi role dan cabang di server.
 * @param params Kredensial login, cabang terpilih, dan preferensi tetap masuk.
 * @returns ApiResponse berisi AuthSession tersimpan atau pesan error aman.
 */
export async function signInInternal(params: SignInParams): Promise<ApiResponse<AuthSession>> {
  const normalizedEmail = params.email.trim().toLowerCase();
  if (!normalizedEmail || !params.password) {
    return {
      ok: false,
      error: {
        code: 'VALIDATION_ERROR',
        message: 'Email dan kata sandi wajib diisi.',
        retryable: false,
      },
    };
  }

  if (!isSupabaseConfigured()) {
    return {
      ok: false,
      error: {
        code: 'CONFIG_ERROR',
        message: 'Konfigurasi Supabase belum diatur di file .env.',
        retryable: false,
      },
    };
  }

  try {
    const { data, error } = await supabase.auth.signInWithPassword({
      email: normalizedEmail,
      password: params.password,
    });

    if (error || !data.session || !data.user) {
      const status = error?.status ?? 401;
      const normalizedMessage = error?.message.toLowerCase() ?? '';
      const isNetworkFailure =
        status === 0 ||
        error?.name === 'AbortError' ||
        normalizedMessage.includes('fetch') ||
        normalizedMessage.includes('timeout') ||
        normalizedMessage.includes('abort') ||
        normalizedMessage.includes('network');
      console.warn('[authService.signInInternal]', `Login ditolak (status ${status})`);
      return {
        ok: false,
        error: {
          code: isNetworkFailure ? 'NETWORK_ERROR' : 'INVALID_CREDENTIALS',
          status: isNetworkFailure ? undefined : status,
          message: isNetworkFailure
            ? 'Tidak dapat terhubung ke server autentikasi. Periksa koneksi internet Anda.'
            : 'Email atau kata sandi salah.',
          retryable: isNetworkFailure,
        },
      };
    }

    const profileResult = await fetchVerifiedProfile(data.user.id, data.session.access_token);
    if (!profileResult.ok) {
      await signOutInternal();
      return profileResult;
    }

    const accessCheck = validateProfileAccess(profileResult.data, params.selectedBranchId);
    if (!accessCheck.ok) {
      await signOutInternal();
      return accessCheck;
    }

    const session: AuthSession = {
      accessToken: data.session.access_token,
      refreshToken: data.session.refresh_token,
      userId: data.user.id,
      role: accessCheck.data.role,
      branchId: accessCheck.data.branch_id,
      keepLoggedIn: params.keepLoggedIn,
    };

    const saved = await saveSession(session);
    if (!saved) {
      await signOutInternal();
      return {
        ok: false,
        error: {
          code: 'SECURE_STORE_ERROR',
          message: 'Gagal menyimpan sesi terenkripsi di perangkat. Silakan coba lagi.',
          retryable: false,
        },
      };
    }

    return { ok: true, data: session };
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Gangguan proses masuk';
    console.error('[authService.signInInternal]', message);
    return {
      ok: false,
      error: {
        code: 'AUTH_UNEXPECTED_ERROR',
        message: 'Terjadi gangguan saat memproses login. Silakan coba lagi.',
        retryable: true,
      },
    };
  }
}

/**
 * Memvalidasi ulang sesi tersimpan saat aplikasi baru dibuka (cold start).
 * Menghapus sesi jika keepLoggedIn bernilai false atau validasi server gagal.
 * @param signal AbortSignal opsional untuk pembatalan saat komponen unmount.
 * @returns ApiResponse berisi AuthSession valid, null jika belum login, atau error jika sesi ditolak.
 */
export async function revalidateColdStartSession(
  signal?: AbortSignal
): Promise<ApiResponse<AuthSession | null>> {
  const stored = await getSession();
  if (!stored) {
    return { ok: true, data: null };
  }

  if (!stored.keepLoggedIn) {
    await signOutInternal();
    return { ok: true, data: null };
  }

  if (!isSupabaseConfigured()) {
    await signOutInternal();
    return {
      ok: false,
      error: {
        code: 'CONFIG_ERROR',
        message: 'Sesi sebelumnya dibersihkan karena konfigurasi server belum tersedia.',
        retryable: false,
      },
    };
  }

  try {
    const { data, error } = await supabase.auth.setSession({
      access_token: stored.accessToken,
      refresh_token: stored.refreshToken,
    });

    if (signal?.aborted) {
      return {
        ok: false,
        error: {
          code: 'REQUEST_ABORTED',
          message: 'Validasi sesi dibatalkan.',
          retryable: false,
        },
      };
    }

    if (error || !data.session || !data.user) {
      console.warn('[authService.revalidateColdStartSession]', 'Token sesi tidak lagi berlaku');
      await signOutInternal();
      return {
        ok: false,
        error: {
          code: 'SESSION_EXPIRED',
          status: 401,
          message: 'Sesi Anda telah berakhir. Silakan login kembali.',
          retryable: false,
        },
      };
    }

    const profileResult = await fetchVerifiedProfile(
      data.user.id,
      data.session.access_token,
      signal
    );

    if (!profileResult.ok) {
      if (profileResult.error.code === 'REQUEST_ABORTED') {
        return profileResult;
      }
      await signOutInternal();
      return {
        ok: false,
        error: {
          code: profileResult.error.code,
          status: profileResult.error.status,
          message: 'Validasi sesi ke server gagal. Silakan login kembali.',
          retryable: false,
        },
      };
    }

    const accessCheck = validateProfileAccess(profileResult.data, stored.branchId);
    if (!accessCheck.ok) {
      await signOutInternal();
      return accessCheck;
    }

    const updatedSession: AuthSession = {
      accessToken: data.session.access_token,
      refreshToken: data.session.refresh_token,
      userId: data.user.id,
      role: accessCheck.data.role,
      branchId: accessCheck.data.branch_id,
      keepLoggedIn: stored.keepLoggedIn,
    };

    const saved = await saveSession(updatedSession);
    if (!saved) {
      await signOutInternal();
      return {
        ok: false,
        error: {
          code: 'SECURE_STORE_ERROR',
          message: 'Gagal memperbarui sesi terenkripsi. Silakan login kembali.',
          retryable: false,
        },
      };
    }

    return { ok: true, data: updatedSession };
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Gagal memvalidasi sesi awal';
    console.error('[authService.revalidateColdStartSession]', message);
    await signOutInternal();
    return {
      ok: false,
      error: {
        code: 'SESSION_VALIDATION_FAILED',
        message: 'Sesi tidak dapat diverifikasi saat aplikasi dibuka. Silakan login kembali.',
        retryable: false,
      },
    };
  }
}

/**
 * Memvalidasi ulang sesi aktif ketika aplikasi kembali ke foreground (AppState active).
 * Mempertahankan sesi saat jaringan offline agar antrean offline tetap dapat disinkronkan.
 * @param signal AbortSignal opsional untuk pembatalan request.
 * @returns ApiResponse berisi AuthSession jika valid/offline, null jika belum login, atau error jika ditolak server.
 */
export async function revalidateActiveSession(
  signal?: AbortSignal
): Promise<ApiResponse<AuthSession | null>> {
  const stored = await getSession();
  if (!stored) {
    return { ok: true, data: null };
  }

  if (!isSupabaseConfigured()) {
    return { ok: true, data: stored };
  }

  const profileResult = await fetchVerifiedProfile(stored.userId, stored.accessToken, signal);
  if (!profileResult.ok) {
    if (profileResult.error.code === 'REQUEST_ABORTED') {
      return profileResult;
    }
    if (profileResult.error.retryable) {
      return { ok: true, data: stored };
    }
    await signOutInternal();
    return profileResult;
  }

  const accessCheck = validateProfileAccess(profileResult.data, stored.branchId);
  if (!accessCheck.ok) {
    await signOutInternal();
    return accessCheck;
  }

  return { ok: true, data: stored };
}
