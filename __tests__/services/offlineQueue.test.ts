import AsyncStorage from '@react-native-async-storage/async-storage';
import type { OfflineQueueItem } from '@/types';
import { enqueue, flush, getQueue } from '@/services/offlineQueue';

const createQueueItem = (queueId: string): OfflineQueueItem => ({
  queueId,
  bookingId: `booking-${queueId}`,
  payload: { bookingId: `booking-${queueId}`, dispatchStatus: 'assigned' },
  createdAt: '2026-12-06T10:00:00.000Z',
  retryCount: 0,
});

describe('offlineQueue', () => {
  beforeEach(async () => {
    jest.clearAllMocks();
    await AsyncStorage.clear();
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('flushes queued items in FIFO order', async () => {
    const items = ['first', 'second', 'third'].map(createQueueItem);
    for (const item of items) {
      await enqueue(item);
    }

    const sentQueueIds: string[] = [];
    const result = await flush(async (item) => {
      sentQueueIds.push(item.queueId);
      return { ok: true, data: null };
    });

    expect(result).toEqual({ ok: true, data: 3 });
    expect(sentQueueIds).toEqual(['first', 'second', 'third']);
    expect(await getQueue()).toEqual([]);
  });

  it('persists every item from concurrent enqueue calls without overwriting', async () => {
    const items = Array.from({ length: 10 }, (_, index) =>
      createQueueItem(`parallel-${index}`)
    );

    const results = await Promise.all(items.map((item) => enqueue(item)));

    expect(results).toEqual(Array(10).fill(true));
    expect((await getQueue()).map((item) => item.queueId)).toEqual(
      items.map((item) => item.queueId)
    );
  });

  it('does not duplicate an item when enqueue receives an existing queueId', async () => {
    const originalItem = createQueueItem('same-id');
    const duplicateItem = {
      ...originalItem,
      payload: { ...originalItem.payload, notes: 'duplicate attempt' },
    };

    await expect(enqueue(originalItem)).resolves.toBe(true);
    await expect(enqueue(duplicateItem)).resolves.toBe(true);

    expect(await getQueue()).toEqual([originalItem]);
  });

  it('rejects JWTs embedded in nested payload fields', async () => {
    const consoleWarn = jest.spyOn(console, 'warn').mockImplementation(() => undefined);
    const token =
      'eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiIxMjM0NTY3ODkwIn0.signature12345678';
    const item = createQueueItem('nested-jwt');
    item.payload.notes = `diagnostic detail: ${token}`;

    await expect(enqueue(item)).resolves.toBe(false);
    expect(await getQueue()).toEqual([]);
    expect(consoleWarn).toHaveBeenCalledWith(
      '[offlineQueue.enqueue]',
      'Item antrean tidak valid atau mengandung data sensitif.'
    );
  });

  it('keeps failed or thrown items in FIFO order until each send succeeds', async () => {
    const items = ['first', 'second', 'third'].map(createQueueItem);
    for (const item of items) {
      await enqueue(item);
    }

    const failure = await flush(async () => ({
      ok: false,
      error: {
        code: 'NETWORK_ERROR',
        message: 'Network unavailable',
        retryable: true,
      },
    }));
    expect(failure.ok).toBe(false);
    expect((await getQueue()).map((item) => item.queueId)).toEqual([
      'first',
      'second',
      'third',
    ]);

    const consoleError = jest.spyOn(console, 'error').mockImplementation(() => undefined);
    const thrownFailure = await flush(async () => {
      throw new Error('Network unavailable');
    });
    expect(thrownFailure).toMatchObject({
      ok: false,
      error: { code: 'QUEUE_FLUSH_FAILED' },
    });
    expect((await getQueue()).map((item) => item.queueId)).toEqual([
      'first',
      'second',
      'third',
    ]);
    expect(consoleError).toHaveBeenCalled();

    const sentQueueIds: string[] = [];
    const recovered = await flush(async (item) => {
      sentQueueIds.push(item.queueId);
      return { ok: true, data: null };
    });

    expect(recovered).toEqual({ ok: true, data: 3 });
    expect(sentQueueIds).toEqual(['first', 'second', 'third']);
    expect(await getQueue()).toEqual([]);
  });
});
