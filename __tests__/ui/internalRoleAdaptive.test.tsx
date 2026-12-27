import { fireEvent, render, screen } from '@testing-library/react-native';
import InternalTaskDetailScreen from '@/app/(internal)/task/[id]';
import InternalTasksScreen from '@/app/(internal)';
import { useInternalTaskList } from '@/hooks/useInternalTaskList';
import { useRouteGuard } from '@/hooks/useRouteGuard';
import { fetchTaskDetailById } from '@/services/taskService';
import type { AuthSession, InternalRole, InternalTaskDTO } from '@/types';

jest.mock('expo-router', () => ({
  router: { push: jest.fn() },
  useLocalSearchParams: jest.fn(() => ({ id: 'task-1' })),
}));

jest.mock('@/hooks/useInternalTaskList', () => ({
  useInternalTaskList: jest.fn(),
}));

jest.mock('@/hooks/useRouteGuard', () => ({
  useRouteGuard: jest.fn(),
}));

jest.mock('@/services/taskService', () => ({
  fetchTaskDetailById: jest.fn(),
  updateTaskStatus: jest.fn(),
  uploadTaskPhoto: jest.fn(),
}));

jest.mock('@/components/common/CameraCaptureModal', () => ({
  CameraCaptureModal: () => null,
}));

jest.mock('@/hooks/useTelephony', () => ({
  useTelephony: () => ({
    dialPhone: jest.fn(),
    sendWhatsApp: jest.fn(),
  }),
}));

const useInternalTaskListMock = jest.mocked(useInternalTaskList);
const useRouteGuardMock = jest.mocked(useRouteGuard);
const fetchTaskDetailByIdMock = jest.mocked(fetchTaskDetailById);

const task: InternalTaskDTO = {
  id: 'task-1',
  bookingCode: 'DM-2026-001',
  branchId: 'sukun',
  catName: 'Milo',
  serviceMethod: 'pick_up_delivery',
  groomingStatus: 'waiting',
  dispatchStatus: 'assigned',
  bookingDate: '2026-12-07',
  timeSlot: '09:00 - 10:00',
  customerName: 'Ayu',
  customerPhone: '628123456789',
  weightCategory: 'M_L',
  temperament: 'normal',
};

function sessionFor(role: InternalRole): AuthSession {
  return {
    accessToken: 'test-access-token',
    refreshToken: 'test-refresh-token',
    userId: 'user-1',
    role,
    branchId: 'sukun',
    keepLoggedIn: true,
  };
}

function setTaskListState(isOffline: boolean, queuedCount: number): void {
  useInternalTaskListMock.mockReturnValue({
    tasks: [],
    isLoading: false,
    isOffline,
    errorMessage: null,
    queuedCount,
    isSyncing: false,
    syncError: null,
    isLoggingOut: false,
    reloadTasks: jest.fn(),
    handleSync: jest.fn(async () => undefined),
    handleLogout: jest.fn(async () => undefined),
  });
}

async function renderTaskDetail(role: InternalRole, temperatureC = 38.5): Promise<void> {
  useRouteGuardMock.mockReturnValue({
    isChecking: false,
    isAuthorized: true,
    redirectHref: null,
    session: sessionFor(role),
  });
  fetchTaskDetailByIdMock.mockResolvedValue({
    ok: true,
    data: { ...task, temperatureC },
  });

  await render(<InternalTaskDetailScreen />);
  await screen.findByText('Detail Tugas DM-2026-001');
}

describe('SCR-05 offline queue status', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('shows the offline alert and the queued item count', async () => {
    setTaskListState(true, 3);

    await render(<InternalTasksScreen />);

    expect(screen.getByRole('alert')).toBeTruthy();
    expect(screen.getByText('Koneksi offline atau tidak stabil.')).toBeTruthy();
    expect(screen.getByText(/Antrean tertunda:\s*3\s*item/)).toBeTruthy();
  });

  it('hides the offline alert when online with an empty queue', async () => {
    setTaskListState(false, 0);

    await render(<InternalTasksScreen />);

    expect(screen.queryByText('Koneksi offline atau tidak stabil.')).toBeNull();
    expect(screen.queryByText(/Antrean tertunda:\s*0\s*item/)).toBeNull();
  });
});

describe('SCR-06 role-adaptive detail', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    fetchTaskDetailByIdMock.mockResolvedValue({ ok: true, data: task });
  });

  it('shows driver actions without staff screening controls', async () => {
    await renderTaskDetail('driver');

    expect(
      screen.getByRole('header', { name: 'Pengantaran / Penjemputan' })
    ).toBeTruthy();
    expect(
      screen.getByRole('button', { name: 'Ubah status pengiriman ke heading_to_location' })
    ).toBeTruthy();
    expect(screen.getByLabelText('Catatan serah terima')).toBeTruthy();
    expect(screen.queryByText('Perawatan & Skrining Klinis')).toBeNull();
    expect(screen.queryByLabelText('Suhu tubuh kucing dalam derajat Celsius')).toBeNull();
  });

  it('shows staff screening controls without driver actions', async () => {
    await renderTaskDetail('staff');

    expect(
      screen.getByRole('header', { name: 'Perawatan & Skrining Klinis' })
    ).toBeTruthy();
    expect(screen.getByLabelText('Suhu tubuh kucing dalam derajat Celsius')).toBeTruthy();
    expect(
      screen.getByRole('button', { name: 'Ubah status perawatan ke bathing' })
    ).toBeTruthy();
    expect(screen.queryByText('Pengantaran / Penjemputan')).toBeNull();
    expect(screen.queryByLabelText('Catatan serah terima')).toBeNull();
  });

  it('announces temperature warnings only outside the inclusive normal range', async () => {
    await renderTaskDetail('staff');
    const temperatureInput = screen.getByLabelText(
      'Suhu tubuh kucing dalam derajat Celsius'
    );

    for (const [temperature, shouldWarn] of [
      ['37.8', false],
      ['39.2', false],
      ['37.7', true],
      ['39.3', true],
    ] as const) {
      await fireEvent.changeText(temperatureInput, temperature);

      if (shouldWarn) {
        expect(screen.getByRole('alert')).toBeTruthy();
        expect(screen.getByText(/Peringatan Klinis/)).toBeTruthy();
      } else {
        expect(screen.queryByRole('alert')).toBeNull();
        expect(screen.queryByText(/Peringatan Klinis/)).toBeNull();
      }
    }
  });
});
