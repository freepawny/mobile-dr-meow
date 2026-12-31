import { fireEvent, render, screen } from '@testing-library/react-native';
import InternalTasksScreen from '@/app/(internal)';
import InternalTaskDetailScreen from '@/app/(internal)/task/[id]';
import { useInternalTaskList } from '@/hooks/useInternalTaskList';
import { useRouteGuard } from '@/hooks/useRouteGuard';
import { fetchTaskDetailById } from '@/services/taskService';
import type { AuthSession, InternalRole, InternalTaskDTO } from '@/types';

jest.mock('expo-router', () => ({
  router: { push: jest.fn(), back: jest.fn(), canGoBack: () => true, replace: jest.fn() },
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
    tasks: [task],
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

async function renderTaskDetail(role: InternalRole, temperatureC = 37.8): Promise<void> {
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

describe('SCR-05 offline queue status dan filter', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('menampilkan alert offline dan jumlah antrean tertunda', async () => {
    setTaskListState(true, 3);
    await render(<InternalTasksScreen />);

    expect(screen.getByRole('alert')).toBeTruthy();
    expect(screen.getByText('Koneksi offline atau tidak stabil.')).toBeTruthy();
    expect(screen.getByText(/Antrean tertunda:\s*3\s*item/)).toBeTruthy();
  });

  it('menyembunyikan alert offline saat online dan antrean kosong serta memfilter status', async () => {
    setTaskListState(false, 0);
    await render(<InternalTasksScreen />);

    expect(screen.queryByText('Koneksi offline atau tidak stabil.')).toBeNull();
    expect(screen.getByText('Milo')).toBeTruthy();

    await fireEvent.press(screen.getByRole('button', { name: 'Filter status Siap' }));
    expect(screen.queryByText('Milo')).toBeNull();
  });
});

describe('SCR-06 role-adaptive detail dengan PrecisionDial suhu', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    fetchTaskDetailByIdMock.mockResolvedValue({ ok: true, data: task });
  });

  it('menampilkan aksi driver tanpa kontrol skrining staf', async () => {
    await renderTaskDetail('driver');

    expect(screen.getByRole('header', { name: 'Pengantaran / Penjemputan' })).toBeTruthy();
    expect(
      screen.getByRole('button', { name: 'Ubah status pengiriman ke heading_to_location' })
    ).toBeTruthy();
    expect(screen.getByLabelText('Catatan serah terima')).toBeTruthy();
    expect(screen.queryByText('Perawatan & Skrining Klinis')).toBeNull();
  });

  it('menampilkan dial suhu staf tanpa aksi driver', async () => {
    await renderTaskDetail('staff');

    expect(screen.getByRole('header', { name: 'Perawatan & Skrining Klinis' })).toBeTruthy();
    expect(screen.getByLabelText('Suhu tubuh kucing dalam derajat Celsius')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Ubah status perawatan ke bathing' })).toBeTruthy();
    expect(screen.queryByText('Pengantaran / Penjemputan')).toBeNull();
  });

  it('memicu peringatan klinis hanya di luar rentang normal 37.8–39.2 °C', async () => {
    await renderTaskDetail('staff', 37.8);
    expect(screen.queryByRole('alert')).toBeNull();

    // Turun 0.1 -> 37.7°C (di bawah batas bawah -> alert!)
    await fireEvent.press(
      screen.getByRole('button', { name: 'Turunkan suhu 0.1 derajat Celsius' })
    );
    expect(screen.getByRole('alert')).toBeTruthy();
    expect(screen.getByText(/Peringatan Klinis:/)).toBeTruthy();

    // Naik 0.1 -> 37.8°C (normal lagi)
    await fireEvent.press(
      screen.getByRole('button', { name: 'Naikkan suhu 0.1 derajat Celsius' })
    );
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('memicu peringatan klinis di atas 39.2 °C', async () => {
    await renderTaskDetail('staff', 39.2);
    expect(screen.queryByRole('alert')).toBeNull();

    await fireEvent.press(
      screen.getByRole('button', { name: 'Naikkan suhu 0.1 derajat Celsius' })
    );
    expect(screen.getByRole('alert')).toBeTruthy();
    expect(screen.getByText(/Peringatan Klinis:/)).toBeTruthy();
  });
});
