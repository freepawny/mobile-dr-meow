import { CAMERA_CONFIG, SUPABASE_BUCKETS } from '@/constants/config';
import { apiGet, apiPatch, apiPost } from '@/services/apiClient';
import { enqueue } from '@/services/offlineQueue';
import { getSession } from '@/services/secureStorage';
import { isSupabaseConfigured, supabase } from '@/services/supabaseClient';
import {
  fetchBranchTasks,
  sendQueuedTaskUpdate,
  updateTaskStatus,
} from '@/services/taskService';
import type { AuthSession, OfflineQueueItem } from '@/types';

jest.mock('@/services/apiClient', () => ({
  apiGet: jest.fn(),
  apiPatch: jest.fn(),
  apiPost: jest.fn(),
}));

jest.mock('@/services/offlineQueue', () => ({
  enqueue: jest.fn(),
}));

jest.mock('@/services/secureStorage', () => ({
  getSession: jest.fn(),
}));

jest.mock('@/services/supabaseClient', () => ({
  isSupabaseConfigured: jest.fn(),
  supabase: {
    storage: {
      from: jest.fn(),
    },
  },
}));

jest.mock(
  'expo-file-system',
  () => ({
    File: jest.fn().mockImplementation(() => ({
      arrayBuffer: async () => new Uint8Array([0xff, 0xd8, 0xff]).buffer,
      extension: '.jpg',
    })),
  }),
  { virtual: true }
);

const apiGetMock = jest.mocked(apiGet);
const apiPatchMock = jest.mocked(apiPatch);
const apiPostMock = jest.mocked(apiPost);
const enqueueMock = jest.mocked(enqueue);
const getSessionMock = jest.mocked(getSession);
const isSupabaseConfiguredMock = jest.mocked(isSupabaseConfigured);
const storageFromMock = jest.mocked(supabase.storage.from);
const storageUploadMock = jest.fn();
const createSignedUrlMock = jest.fn();

const accessToken = 'headersegment.payloadsegment.signaturesegment';
const session: AuthSession = {
  accessToken,
  refreshToken: 'refresh-token-value',
  userId: 'user-1',
  role: 'staff',
  branchId: 'pakis',
  keepLoggedIn: true,
};

function createQueuedItem(): OfflineQueueItem {
  return {
    queueId: 'queue-1',
    bookingId: 'booking-1',
    payload: {
      bookingId: 'booking-1',
      dispatchStatus: 'picked_up',
    },
    localPhotoUri: 'file:///cache/cat-photo.jpg',
    createdAt: '2026-12-06T10:00:00.000Z',
    retryCount: 0,
  };
}

describe('taskService', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    getSessionMock.mockResolvedValue(session);
    isSupabaseConfiguredMock.mockReturnValue(true);
    apiGetMock.mockResolvedValue({ ok: true, data: [] });
    apiPatchMock.mockResolvedValue({ ok: true, data: [{ id: 'booking-1' }] });
    apiPostMock.mockResolvedValue({ ok: true, data: null });
    enqueueMock.mockResolvedValue(true);
    storageUploadMock.mockResolvedValue({ error: null });
    createSignedUrlMock.mockResolvedValue({
      data: { signedUrl: 'https://example.test/signed-photo' },
      error: null,
    });
    storageFromMock.mockReturnValue(
      {
        upload: storageUploadMock,
        createSignedUrl: createSignedUrlMock,
      } as never
    );
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('filters branch tasks by the active branch and forwards the AbortSignal', async () => {
    const controller = new AbortController();

    await fetchBranchTasks(controller.signal);

    expect(apiGetMock).toHaveBeenCalledWith(
      expect.stringContaining('/rest/v1/bookings?branch_id=eq.pakis'),
      expect.objectContaining({
        requiresAuth: true,
        signal: controller.signal,
        parse: expect.any(Function),
      })
    );
  });

  it('queues a retryable offline update with its local photo and no session token', async () => {
    apiPatchMock.mockResolvedValue({
      ok: false,
      error: {
        code: 'NETWORK_ERROR',
        message: 'Network unavailable',
        retryable: true,
      },
    });

    const result = await updateTaskStatus(
      {
        bookingId: 'booking-1',
        groomingStatus: 'bathing',
        temperatureC: 38.5,
      },
      { localPhotoUri: 'file:///cache/intake.jpg' }
    );

    expect(result).toMatchObject({
      ok: true,
      data: { status: 'pending', queueId: expect.any(String) },
    });
    expect(enqueueMock).toHaveBeenCalledWith(
      expect.objectContaining({
        bookingId: 'booking-1',
        payload: {
          bookingId: 'booking-1',
          groomingStatus: 'bathing',
          temperatureC: 38.5,
        },
        localPhotoUri: 'file:///cache/intake.jpg',
        retryCount: 0,
      })
    );

    const queuedItem = enqueueMock.mock.calls[0][0];
    expect(queuedItem).not.toHaveProperty('accessToken');
    expect(queuedItem).not.toHaveProperty('refreshToken');
    expect(JSON.stringify(queuedItem)).not.toContain(accessToken);
    expect(JSON.stringify(queuedItem)).not.toMatch(/authorization|accessToken|refreshToken/i);
    expect(apiPostMock).not.toHaveBeenCalled();
  });

  it('uploads a queued photo before sending task mutations', async () => {
    const events: string[] = [];
    getSessionMock.mockResolvedValue({ ...session, role: 'driver', branchId: 'sukun' });
    storageUploadMock.mockImplementation(async () => {
      events.push('upload');
      return { error: null };
    });
    createSignedUrlMock.mockImplementation(async () => {
      events.push('sign');
      return {
        data: { signedUrl: 'https://example.test/signed-photo' },
        error: null,
      };
    });
    apiPatchMock.mockImplementation(async () => {
      events.push('patch');
      return { ok: true, data: [{ id: 'booking-1' }] };
    });
    apiPostMock.mockImplementation(async () => {
      events.push('post');
      return { ok: true, data: null };
    });

    const result = await sendQueuedTaskUpdate(createQueuedItem());

    expect(result).toEqual({ ok: true, data: undefined });
    expect(storageFromMock).toHaveBeenCalledWith(SUPABASE_BUCKETS.HANDOVER_PHOTOS);
    expect(storageUploadMock).toHaveBeenCalledWith(
      expect.stringMatching(/^sukun\/booking-1\/.+\.jpg$/),
      expect.any(ArrayBuffer),
      { contentType: 'image/jpeg', upsert: false }
    );
    expect(createSignedUrlMock).toHaveBeenCalledWith(
      expect.stringMatching(/^sukun\/booking-1\/.+\.jpg$/),
      CAMERA_CONFIG.GUEST_SIGNED_URL_EXPIRY_SECONDS
    );
    expect(apiPatchMock).toHaveBeenCalledWith(
      '/rest/v1/bookings?id=eq.booking-1&select=id',
      { dispatch_status: 'picked_up' },
      expect.objectContaining({ requiresAuth: true })
    );
    expect(apiPostMock).toHaveBeenCalledWith(
      '/rest/v1/task_updates',
      expect.objectContaining({
        booking_id: 'booking-1',
        photo_path: expect.stringMatching(
          new RegExp(`^${SUPABASE_BUCKETS.HANDOVER_PHOTOS}/sukun/booking-1/.+\\.jpg$`)
        ),
        photo_signed_url: 'https://example.test/signed-photo',
      }),
      expect.objectContaining({ requiresAuth: true })
    );
    expect(events).toEqual(['upload', 'sign', 'patch', 'post']);
  });

  it('does not send task mutations when queued photo upload fails', async () => {
    const consoleWarn = jest.spyOn(console, 'warn').mockImplementation(() => undefined);
    storageUploadMock.mockResolvedValue({
      error: { message: 'Storage unavailable' },
    });

    const result = await sendQueuedTaskUpdate(createQueuedItem());

    expect(result).toMatchObject({
      ok: false,
      error: { code: 'STORAGE_UPLOAD_FAILED' },
    });
    expect(consoleWarn).toHaveBeenCalledWith(
      '[taskService.uploadTaskPhoto]',
      'Storage unavailable'
    );
    expect(createSignedUrlMock).not.toHaveBeenCalled();
    expect(apiPatchMock).not.toHaveBeenCalled();
    expect(apiPostMock).not.toHaveBeenCalled();
  });
});
