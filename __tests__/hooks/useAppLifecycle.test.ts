import { act, renderHook } from '@testing-library/react-native';
import { AppState, type AppStateStatus } from 'react-native';
import { flush, getQueue } from '@/services/offlineQueue';
import { useAppLifecycle } from '@/hooks/useAppLifecycle';

jest.mock('@/services/offlineQueue', () => ({
  flush: jest.fn(),
  getQueue: jest.fn(),
}));

const flushMock = jest.mocked(flush);
const getQueueMock = jest.mocked(getQueue);
const removeMock = jest.fn();
let appStateChangeListener: ((nextState: AppStateStatus) => void) | null = null;
const initialAppState = AppState.currentState;

function emitAppState(nextState: AppStateStatus): void {
  if (!appStateChangeListener) {
    throw new Error('AppState change listener has not been registered.');
  }
  appStateChangeListener(nextState);
}

describe('useAppLifecycle', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    appStateChangeListener = null;
    AppState.currentState = 'active';
    getQueueMock.mockResolvedValue([]);
    flushMock.mockResolvedValue({ ok: true, data: 0 });
    jest.spyOn(AppState, 'addEventListener').mockImplementation((_eventName, listener) => {
      appStateChangeListener = listener;
      return { remove: removeMock };
    });
  });

  afterEach(() => {
    jest.restoreAllMocks();
    AppState.currentState = initialAppState;
  });

  it('syncs and revalidates once when the app returns from background to active', async () => {
    const onRevalidate = jest.fn(async () => undefined);
    const sendQueuedUpdate = jest.fn(async () => ({ ok: true as const, data: undefined }));
    await renderHook(() => useAppLifecycle({ onRevalidate, sendQueuedUpdate }));

    await act(async () => {
      emitAppState('background');
      emitAppState('active');
    });

    expect(flushMock).toHaveBeenCalledTimes(1);
    expect(onRevalidate).toHaveBeenCalledTimes(1);
  });

  it('does not sync or revalidate for active-to-background or active-to-active transitions', async () => {
    const onRevalidate = jest.fn(async () => undefined);
    const sendQueuedUpdate = jest.fn(async () => ({ ok: true as const, data: undefined }));
    await renderHook(() => useAppLifecycle({ onRevalidate, sendQueuedUpdate }));

    await act(async () => {
      emitAppState('active');
      emitAppState('background');
    });

    expect(flushMock).not.toHaveBeenCalled();
    expect(onRevalidate).not.toHaveBeenCalled();
  });

  it('removes the AppState listener on unmount', async () => {
    const onRevalidate = jest.fn(async () => undefined);
    const sendQueuedUpdate = jest.fn(async () => ({ ok: true as const, data: undefined }));
    const { unmount } = await renderHook(() =>
      useAppLifecycle({ onRevalidate, sendQueuedUpdate })
    );

    await act(async () => {
      await unmount();
    });

    expect(removeMock).toHaveBeenCalledTimes(1);
  });

  it('ignores a stale AppState callback after unmount', async () => {
    const onRevalidate = jest.fn(async () => undefined);
    const sendQueuedUpdate = jest.fn(async () => ({ ok: true as const, data: undefined }));
    const { unmount } = await renderHook(() =>
      useAppLifecycle({ onRevalidate, sendQueuedUpdate })
    );

    await act(async () => {
      await unmount();
    });

    await act(async () => {
      emitAppState('background');
      emitAppState('active');
    });

    expect(flushMock).not.toHaveBeenCalled();
    expect(onRevalidate).not.toHaveBeenCalled();
  });
});
