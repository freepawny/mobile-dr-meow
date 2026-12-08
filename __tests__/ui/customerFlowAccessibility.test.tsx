import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { StyleSheet, View } from 'react-native';
import CustomerBookingScreen from '@/app/(customer)/booking';
import CustomerHomeScreen from '@/app/(customer)/index';
import CustomerTrackingScreen from '@/app/(customer)/tracking';
import { ChoiceGroup } from '@/components/customer/ChoiceGroup';
import { LBS_SIMULATION_POINTS } from '@/constants/businessRules';
import type { ChoiceOption } from '@/constants/customerOptions';
import { TOUCH_TARGET } from '@/constants/theme';
import * as bookingService from '@/services/bookingService';
import * as notificationService from '@/services/notificationService';
import * as telephonyService from '@/services/telephonyService';
import type { ApiResponse, BookingResponseDTO } from '@/types';

const mockRouterPush = jest.fn();
const mockRouterReplace = jest.fn();
const mockUseLocalSearchParams = jest.fn(
  (): Record<string, string | undefined> => ({})
);

jest.mock('expo-router', () => {
  const React = jest.requireActual<typeof import('react')>('react');
  return {
    router: {
      push: (...args: unknown[]) => mockRouterPush(...args),
      replace: (...args: unknown[]) => mockRouterReplace(...args),
    },
    useLocalSearchParams: () => mockUseLocalSearchParams(),
    useFocusEffect: (effect: () => void | (() => void)): void => {
      React.useEffect(effect, [effect]);
    },
  };
});

jest.mock('react-native-safe-area-context', () => {
  const React = jest.requireActual<typeof import('react')>('react');
  const MockView = jest.requireActual<typeof import('react-native')>('react-native').View;
  return {
    SafeAreaView: (
      props: React.ComponentProps<typeof View> & { edges?: readonly string[] }
    ) => {
      const viewProps = { ...props };
      delete viewProps.edges;
      return React.createElement(MockView, viewProps);
    },
    SafeAreaProvider: (props: React.ComponentProps<typeof View>) =>
      React.createElement(MockView, props),
    useSafeAreaInsets: () => ({ top: 0, right: 0, bottom: 0, left: 0 }),
  };
});

jest.mock('expo-location', () => ({
  requestForegroundPermissionsAsync: jest.fn(async () => ({ granted: false })),
  getCurrentPositionAsync: jest.fn(async () => {
    throw new Error('GPS tidak tersedia pada lingkungan pengujian');
  }),
  Accuracy: { Balanced: 3 },
}));

jest.mock('@/services/bookingService', () => ({
  createGuestBooking: jest.fn(),
  getLastBookingCode: jest.fn(),
  getBookingByCode: jest.fn(),
}));

jest.mock('@/services/notificationService', () => ({
  notifyBookingCreated: jest.fn(),
  notifyBookingStatusChanged: jest.fn(),
}));

jest.mock('@/services/telephonyService', () => ({
  callPhone: jest.fn(),
  openWhatsApp: jest.fn(),
}));

const mockedCreateGuestBooking = jest.mocked(bookingService.createGuestBooking);
const mockedGetLastBookingCode = jest.mocked(bookingService.getLastBookingCode);
const mockedGetBookingByCode = jest.mocked(bookingService.getBookingByCode);
const mockedNotifyBookingCreated = jest.mocked(notificationService.notifyBookingCreated);
const mockedNotifyBookingStatusChanged = jest.mocked(
  notificationService.notifyBookingStatusChanged
);

const VALID_NON_FRIDAY = '2026-12-05';
const FRIDAY_DATE = '2026-12-04';
const PACKAGE_PRICE_KOMPLIT_S = 55000;

const BASE_BOOKING: BookingResponseDTO = {
  id: 'booking-1',
  bookingCode: 'DMW-ABC123',
  branchId: 'sukun',
  catName: 'Milo',
  serviceMethod: 'drop_off',
  groomingStatus: 'waiting',
  bookingDate: VALID_NON_FRIDAY,
  timeSlot: '08:00 - 09:00',
  temperatureC: 38.5,
  isTempNormal: true,
};

function rupiahPattern(amount: string): RegExp {
  return new RegExp(`Rp ${amount.replace('.', '[.,]')}`);
}

async function fillSchedule(date: string): Promise<void> {
  await fireEvent.changeText(
    screen.getByLabelText('Tanggal booking format tahun-bulan-hari'),
    date
  );
  await fireEvent.press(
    screen.getByRole('button', { name: 'Lanjut ke langkah berikutnya' })
  );
}

async function fillCatProfile(catName: string): Promise<void> {
  await fireEvent.changeText(screen.getByLabelText('Nama kucing'), catName);
  await fireEvent.press(
    screen.getByRole('button', { name: 'Lanjut ke langkah berikutnya' })
  );
}

async function fillContact(name: string, phone: string): Promise<void> {
  await fireEvent.changeText(screen.getByLabelText('Nama pemilik kucing'), name);
  await fireEvent.changeText(screen.getByLabelText('Nomor WhatsApp pemilik'), phone);
}

beforeEach(() => {
  jest.clearAllMocks();
  mockUseLocalSearchParams.mockReturnValue({});
  mockedGetLastBookingCode.mockResolvedValue(null);
  mockedNotifyBookingCreated.mockResolvedValue(undefined);
  mockedNotifyBookingStatusChanged.mockResolvedValue(undefined);
  jest.mocked(telephonyService.callPhone).mockResolvedValue({ ok: true, data: undefined });
  jest.mocked(telephonyService.openWhatsApp).mockResolvedValue({ ok: true, data: undefined });
});

describe('ChoiceGroup accessibility', () => {
  const options: ChoiceOption<'a' | 'b'>[] = [
    { value: 'a', label: 'Opsi A' },
    { value: 'b', label: 'Opsi B' },
  ];

  it('mengekspos peran, label, dan status terpilih ke screen reader', async () => {
    const onSelect = jest.fn();
    await render(
      <ChoiceGroup title="Pilihan" options={options} selected="a" onSelect={onSelect} />
    );

    const selectedOption = screen.getByRole('button', { name: 'Pilih Opsi A' });
    expect(selectedOption.props.accessibilityState).toEqual({
      selected: true,
      disabled: false,
    });

    const unselectedOption = screen.getByRole('button', { name: 'Pilih Opsi B' });
    expect(unselectedOption.props.accessibilityState).toEqual({
      selected: false,
      disabled: false,
    });
  });

  it('meneruskan nilai pilihan baru saat ditekan', async () => {
    const onSelect = jest.fn();
    await render(
      <ChoiceGroup title="Pilihan" options={options} selected="a" onSelect={onSelect} />
    );

    await fireEvent.press(screen.getByRole('button', { name: 'Pilih Opsi B' }));
    expect(onSelect).toHaveBeenCalledWith('b');
  });

  it('memblokir perubahan pilihan saat disabled', async () => {
    const onSelect = jest.fn();
    await render(
      <ChoiceGroup
        title="Pilihan"
        options={options}
        selected="a"
        onSelect={onSelect}
        disabled
      />
    );

    const disabledOption = screen.getByRole('button', { name: 'Pilih Opsi B' });
    expect(disabledOption.props.accessibilityState).toEqual({
      selected: false,
      disabled: true,
    });

    await fireEvent.press(disabledOption);
    expect(onSelect).not.toHaveBeenCalled();
  });
});

describe('SCR-01 home customer', () => {
  it('menampilkan katalog, pintasan booking terakhir, dan target sentuh minimal', async () => {
    mockedGetLastBookingCode.mockResolvedValue('DMW-LAST01');
    await render(<CustomerHomeScreen />);

    await waitFor(() => expect(screen.getByText('Lacak Booking Terakhir')).toBeTruthy());
    expect(screen.getByText('Katalog Paket Grooming')).toBeTruthy();
    expect(screen.getByText('DR. MEOWW Mobile').props.allowFontScaling).toBe(true);

    const reserveButton = screen.getByRole('button', {
      name: 'Buat reservasi grooming baru',
    });
    const flattenedStyle = StyleSheet.flatten(reserveButton.props.style) as {
      minHeight?: number;
    };
    expect(flattenedStyle.minHeight).toBeGreaterThanOrEqual(TOUCH_TARGET.MIN_SIZE);

    await fireEvent.press(
      screen.getByRole('button', { name: 'Lacak booking terakhir DMW-LAST01' })
    );
    expect(mockRouterPush).toHaveBeenCalledWith({
      pathname: '/(customer)/tracking',
      params: { code: 'DMW-LAST01' },
    });
  });

  it('membuka form reservasi dari tombol utama', async () => {
    await render(<CustomerHomeScreen />);

    await fireEvent.press(
      screen.getByRole('button', { name: 'Buat reservasi grooming baru' })
    );
    expect(mockRouterPush).toHaveBeenCalledWith('/(customer)/booking');
  });
});

describe('SCR-02 booking guard dan kalkulator LBS', () => {
  it('menolak tanggal Jumat dengan pesan aksesibel dan tidak lanjut ke langkah 2', async () => {
    await render(<CustomerBookingScreen />);

    await fireEvent.changeText(
      screen.getByLabelText('Tanggal booking format tahun-bulan-hari'),
      FRIDAY_DATE
    );
    await fireEvent.press(
      screen.getByRole('button', { name: 'Lanjut ke langkah berikutnya' })
    );

    expect(
      screen.getByText('Layanan grooming dan kurir libur setiap hari Jumat.')
    ).toBeTruthy();
    expect(screen.getByText('Hari Jumat libur untuk grooming dan kurir.')).toBeTruthy();
    expect(screen.queryByLabelText('Nama kucing')).toBeNull();
  });

  it('menerima tanggal non-Jumat dan lanjut ke langkah 2', async () => {
    await render(<CustomerBookingScreen />);

    await fillSchedule(VALID_NON_FRIDAY);

    await waitFor(() => expect(screen.getByLabelText('Nama kucing')).toBeTruthy());
    expect(screen.getByText('Langkah 2 dari 3')).toBeTruthy();
  });

  it('memperbarui jarak dan ongkir saat titik simulasi zona LBS berubah', async () => {
    await render(<CustomerBookingScreen />);

    await fireEvent.press(screen.getByRole('button', { name: 'Pilih Antar-Jemput Kurir' }));
    await fillSchedule(VALID_NON_FRIDAY);

    await waitFor(() =>
      expect(screen.getByText(new RegExp('Estimasi ongkir LBS: Rp 5[.,]000 \\(2\\.28 km\\)'))).toBeTruthy()
    );

    await fireEvent.press(
      screen.getByRole('button', {
        name: `Pilih ${LBS_SIMULATION_POINTS.zona_4.label}`,
      })
    );

    await waitFor(() =>
      expect(
        screen.getByText(new RegExp('Estimasi ongkir LBS: Rp 22[.,]500 \\(9\\.65 km\\)'))
      ).toBeTruthy()
    );
  });

  it('tidak memungut ongkir untuk metode drop off', async () => {
    await render(<CustomerBookingScreen />);

    await fillSchedule(VALID_NON_FRIDAY);
    await waitFor(() => expect(screen.getByLabelText('Nama kucing')).toBeTruthy());
    await fillCatProfile('Milo');
    await waitFor(() => expect(screen.getByLabelText('Nama pemilik kucing')).toBeTruthy());
    await fillContact('Budi', '081234567890');

    expect(screen.getByText('Ongkir: Rp 0')).toBeTruthy();
    expect(screen.getByText(new RegExp(`Total: ${rupiahPattern('55.000').source}`))).toBeTruthy();
  });

  it('mencegah double-submit, mengirim payload tervalidasi, dan membuka tracking', async () => {
    let resolveCreateBooking: (value: ApiResponse<BookingResponseDTO>) => void = () => {};
    mockedCreateGuestBooking.mockImplementation(
      () =>
        new Promise<ApiResponse<BookingResponseDTO>>((resolve) => {
          resolveCreateBooking = resolve;
        })
    );

    await render(<CustomerBookingScreen />);

    await fillSchedule(VALID_NON_FRIDAY);
    await waitFor(() => expect(screen.getByLabelText('Nama kucing')).toBeTruthy());
    await fillCatProfile('Milo');
    await waitFor(() => expect(screen.getByLabelText('Nama pemilik kucing')).toBeTruthy());
    await fillContact('Budi', '0812-3456-7890');

    const submitButton = screen.getByRole('button', {
      name: 'Kirim reservasi grooming',
    });

    await fireEvent.press(submitButton);
    await fireEvent.press(submitButton);

    expect(mockedCreateGuestBooking).toHaveBeenCalledTimes(1);
    expect(screen.getByText('Mengirim reservasi, mohon tunggu...')).toBeTruthy();

    const [payload] = mockedCreateGuestBooking.mock.calls[0];
    expect(payload).toEqual(
      expect.objectContaining({
        branchId: 'sukun',
        serviceMethod: 'drop_off',
        catName: 'Milo',
        customerName: 'Budi',
        customerPhone: '081234567890',
        deliveryFee: 0,
        totalPrice: PACKAGE_PRICE_KOMPLIT_S,
      })
    );

    await act(async () => {
      resolveCreateBooking({ ok: true, data: BASE_BOOKING });
    });

    await waitFor(() =>
      expect(mockRouterReplace).toHaveBeenCalledWith({
        pathname: '/(customer)/tracking',
        params: { code: BASE_BOOKING.bookingCode },
      })
    );
    expect(mockedNotifyBookingCreated).toHaveBeenCalledWith(BASE_BOOKING);
  });
});

describe('SCR-03 tracking customer', () => {
  it('menampilkan error aksesibel saat kode booking kosong', async () => {
    await render(<CustomerTrackingScreen />);

    await fireEvent.press(
      screen.getByRole('button', { name: 'Cari booking berdasarkan kode' })
    );

    expect(screen.getByText('Masukkan kode booking terlebih dahulu.')).toBeTruthy();

    const alertContainer = screen.getByText('Masukkan kode booking terlebih dahulu.')
      .parent;
    expect(alertContainer?.props.accessibilityRole).toBe('alert');
    expect(alertContainer?.props.accessibilityLiveRegion).toBe('polite');
  });

  it('memuat booking, memperbarui status, dan memanggil notifikasi perubahan status', async () => {
    mockedGetBookingByCode.mockResolvedValue({ ok: true, data: BASE_BOOKING });
    await render(<CustomerTrackingScreen />);

    await fireEvent.changeText(screen.getByLabelText('Kode booking'), 'dmw-abc123');
    await fireEvent.press(
      screen.getByRole('button', { name: 'Cari booking berdasarkan kode' })
    );

    await waitFor(() =>
      expect(screen.getByText(`${BASE_BOOKING.catName} — ${BASE_BOOKING.bookingCode}`)).toBeTruthy()
    );
    expect(screen.getByText('Progres Grooming')).toBeTruthy();
    expect(screen.getByText(/Status: Menunggu Antrian/)).toBeTruthy();
    expect(mockedGetBookingByCode).toHaveBeenCalledWith(
      'DMW-ABC123',
      expect.anything()
    );

    mockedGetBookingByCode.mockResolvedValue({
      ok: true,
      data: { ...BASE_BOOKING, groomingStatus: 'bathing' },
    });

    await fireEvent.press(
      screen.getByRole('button', { name: 'Muat ulang status booking' })
    );

    await waitFor(() =>
      expect(mockedNotifyBookingStatusChanged).toHaveBeenCalledWith(
        expect.objectContaining({ groomingStatus: 'bathing' }),
        'waiting'
      )
    );
    expect(screen.getAllByText(/Sedang Dimandikan/).length).toBeGreaterThan(0);
  });
});
