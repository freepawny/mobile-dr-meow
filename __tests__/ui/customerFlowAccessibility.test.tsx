import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { StyleSheet, View } from 'react-native';
import CustomerBookingScreen from '@/app/(customer)/booking';
import CustomerCatalogScreen from '@/app/(customer)/catalog';
import CustomerHomeScreen from '@/app/(customer)/index';
import CustomerTrackingScreen from '@/app/(customer)/tracking';
import WelcomeHeroScreen from '@/app/(customer)/welcome';
import { ChoiceGroup } from '@/components/customer/ChoiceGroup';
import { LBS_SIMULATION_POINTS } from '@/constants/businessRules';
import type { ChoiceOption } from '@/constants/customerOptions';
import { TOUCH_TARGET } from '@/constants/theme';
import * as bookingService from '@/services/bookingService';
import * as notificationService from '@/services/notificationService';
import * as telephonyService from '@/services/telephonyService';
import * as welcomeService from '@/services/welcomeService';
import type { ApiResponse, BookingResponseDTO } from '@/types';
import { buildUpcomingBookingDates } from '@/utils/businessLogic';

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

jest.mock('@/services/welcomeService', () => ({
  getHasSeenWelcome: jest.fn(),
  markWelcomeSeen: jest.fn(),
}));

const mockedCreateGuestBooking = jest.mocked(bookingService.createGuestBooking);
const mockedGetLastBookingCode = jest.mocked(bookingService.getLastBookingCode);
const mockedGetBookingByCode = jest.mocked(bookingService.getBookingByCode);
const mockedNotifyBookingCreated = jest.mocked(notificationService.notifyBookingCreated);
const mockedNotifyBookingStatusChanged = jest.mocked(
  notificationService.notifyBookingStatusChanged
);
const mockedMarkWelcomeSeen = jest.mocked(welcomeService.markWelcomeSeen);

const UPCOMING = buildUpcomingBookingDates(new Date(), 7);
const VALID_NON_FRIDAY_ITEM = UPCOMING.find((d) => !d.isFriday) ?? UPCOMING[0];
const FRIDAY_ITEM = UPCOMING.find((d) => d.isFriday) ?? UPCOMING[0];

const BASE_BOOKING: BookingResponseDTO = {
  id: 'booking-1',
  bookingCode: 'DMW-ABC123',
  branchId: 'sukun',
  catName: 'Milo',
  serviceMethod: 'drop_off',
  groomingStatus: 'waiting',
  bookingDate: VALID_NON_FRIDAY_ITEM.iso,
  timeSlot: '10:00 - 11:00',
  temperatureC: 38.5,
  isTempNormal: true,
};

function rupiahPattern(amount: string): RegExp {
  return new RegExp(`Rp ${amount.replace('.', '[.,]')}`);
}

beforeEach(() => {
  jest.clearAllMocks();
  mockUseLocalSearchParams.mockReturnValue({});
  mockedGetLastBookingCode.mockResolvedValue(null);
  mockedGetBookingByCode.mockResolvedValue({ ok: true, data: BASE_BOOKING });
  mockedNotifyBookingCreated.mockResolvedValue(undefined);
  mockedNotifyBookingStatusChanged.mockResolvedValue(undefined);
  mockedMarkWelcomeSeen.mockResolvedValue(true);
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
    await fireEvent.press(screen.getByRole('button', { name: 'Pilih Opsi B' }));
    expect(onSelect).toHaveBeenCalledWith('b');
  });
});

describe('SCR-00 welcome hero', () => {
  it('menyimpan flag welcome dan mengarahkan ke beranda atau login internal', async () => {
    await render(<WelcomeHeroScreen />);
    expect(screen.getByText('DR. MEOWW')).toBeTruthy();

    await fireEvent.press(
      screen.getByRole('button', { name: 'Mulai menggunakan DR. MEOWW Mobile' })
    );
    await waitFor(() => expect(mockedMarkWelcomeSeen).toHaveBeenCalledTimes(1));
    await waitFor(() => expect(mockRouterReplace).toHaveBeenCalledWith('/(customer)'));

    await fireEvent.press(
      screen.getByRole('button', { name: 'Buka portal masuk driver dan staf klinik' })
    );
    expect(mockRouterPush).toHaveBeenCalledWith('/(internal)/login');
  });
});

describe('SCR-01 home hub customer', () => {
  it('menampilkan pass booking terakhir, bento LBS/Kontak, dan target sentuh minimal', async () => {
    mockedGetLastBookingCode.mockResolvedValue('DMW-LAST01');
    mockedGetBookingByCode.mockResolvedValue({
      ok: true,
      data: { ...BASE_BOOKING, bookingCode: 'DMW-LAST01' },
    });
    await render(<CustomerHomeScreen />);

    await waitFor(() => expect(screen.getByText('DMW-LAST01')).toBeTruthy());
    expect(screen.getByText('Cabang Operasional Malang')).toBeTruthy();

    const trackButton = screen.getByRole('button', {
      name: 'Lacak booking terakhir DMW-LAST01',
    });
    const flattenedStyle = StyleSheet.flatten(trackButton.props.style) as {
      minHeight?: number;
    };
    expect(flattenedStyle.minHeight).toBeGreaterThanOrEqual(TOUCH_TARGET.MIN_SIZE);

    await fireEvent.press(trackButton);
    expect(mockRouterPush).toHaveBeenCalledWith({
      pathname: '/(customer)/tracking',
      params: { code: 'DMW-LAST01' },
    });
  });

  it('membuka form reservasi dari pass ketika belum ada booking terakhir', async () => {
    await render(<CustomerHomeScreen />);
    await fireEvent.press(
      screen.getByRole('button', { name: 'Buat reservasi grooming baru' })
    );
    expect(mockRouterPush).toHaveBeenCalledWith('/(customer)/booking');
  });
});

describe('SCR-01B catalog paket & tarif', () => {
  it('mengubah paket, memilih bobot, dan meneruskan parameter ke booking', async () => {
    await render(<CustomerCatalogScreen />);

    await fireEvent.press(screen.getByRole('radio', { name: 'Pilih Sensitive' }));
    await fireEvent.press(
      screen.getByRole('button', { name: /Pilih Sensitive Skin ukuran XL/ })
    );
    await fireEvent.press(
      screen.getByRole('button', { name: /Pesan paket Sensitive Skin ukuran XL/ })
    );

    expect(mockRouterPush).toHaveBeenCalledWith({
      pathname: '/(customer)/booking',
      params: { packageId: 'sensitive_skin', weightCategory: 'XL' },
    });
  });
});

describe('SCR-02 booking date strip, wheel picker, dial bobot & LBS', () => {
  it('menolak tanggal Jumat dari date strip dan tidak lanjut ke langkah 2', async () => {
    await render(<CustomerBookingScreen />);

    await fireEvent.press(
      screen.getByRole('button', {
        name: `Pilih tanggal ${FRIDAY_ITEM.dayLabel} ${FRIDAY_ITEM.iso}, libur Jumat`,
      })
    );
    await fireEvent.press(
      screen.getByRole('button', { name: 'Lanjut ke langkah berikutnya' })
    );

    expect(
      screen.getByText('Layanan grooming dan kurir libur setiap hari Jumat.')
    ).toBeTruthy();
    expect(screen.queryByLabelText('Nama kucing')).toBeNull();
  });

  it('mendukung wheel slot, dial bobot, simulasi LBS, dan anti double-submit', async () => {
    let resolveCreate: (value: ApiResponse<BookingResponseDTO>) => void = () => {};
    mockedCreateGuestBooking.mockImplementation(
      () =>
        new Promise<ApiResponse<BookingResponseDTO>>((resolve) => {
          resolveCreate = resolve;
        })
    );

    await render(<CustomerBookingScreen />);

    await fireEvent.press(screen.getByRole('button', { name: 'Pilih Antar-Jemput' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Slot waktu lebih siang' }));
    await fireEvent.press(
      screen.getByRole('button', { name: 'Lanjut ke langkah berikutnya' })
    );

    await waitFor(() => expect(screen.getByLabelText('Nama kucing')).toBeTruthy());
    await fireEvent.changeText(screen.getByLabelText('Nama kucing'), 'Milo');

    // Tekan tombol stepper dial bobot 2x: 1.8 -> 2.0 kg (berubah ke kategori M/L)
    const plusBtn = screen.getByRole('button', { name: 'Tambah berat kucing 0.1 kg' });
    await fireEvent.press(plusBtn);
    await fireEvent.press(plusBtn);
    expect(screen.getByText(/Kategori M\/L/)).toBeTruthy();

    await fireEvent.press(
      screen.getByRole('button', {
        name: `Pilih ${LBS_SIMULATION_POINTS.zona_4.label}`,
      })
    );
    await waitFor(() =>
      expect(
        screen.getByText(new RegExp('Estimasi ongkir LBS: Rp 22[.,]500'))
      ).toBeTruthy()
    );

    await fireEvent.press(
      screen.getByRole('button', { name: 'Lanjut ke langkah berikutnya' })
    );
    await waitFor(() => expect(screen.getByLabelText('Nama pemilik kucing')).toBeTruthy());
    await fireEvent.changeText(screen.getByLabelText('Nama pemilik kucing'), 'Budi');
    await fireEvent.changeText(screen.getByLabelText('Nomor WhatsApp pemilik'), '0812-3456-7890');

    expect(screen.getByText(rupiahPattern('60.000'))).toBeTruthy();

    const submitBtn = screen.getByRole('button', { name: 'Kirim reservasi grooming' });
    await fireEvent.press(submitBtn);
    await fireEvent.press(submitBtn);
    expect(mockedCreateGuestBooking).toHaveBeenCalledTimes(1);

    await act(async () => {
      resolveCreate({ ok: true, data: BASE_BOOKING });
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

describe('SCR-03 tracking customer 4-orb timeline', () => {
  it('menampilkan error aksesibel saat kode booking kosong', async () => {
    await render(<CustomerTrackingScreen />);

    await fireEvent.press(
      screen.getByRole('button', { name: 'Cari booking berdasarkan kode' })
    );
    expect(screen.getByText('Masukkan kode booking terlebih dahulu.')).toBeTruthy();
    expect(screen.getByRole('alert')).toBeTruthy();
  });

  it('memuat booking, menampilkan 4 orb progres, dan memicu notifikasi saat status berubah', async () => {
    mockedGetBookingByCode.mockResolvedValue({ ok: true, data: BASE_BOOKING });
    await render(<CustomerTrackingScreen />);

    await fireEvent.changeText(screen.getByLabelText('Kode booking'), 'dmw-abc123');
    await fireEvent.press(
      screen.getByRole('button', { name: 'Cari booking berdasarkan kode' })
    );

    await waitFor(() =>
      expect(screen.getByText(`${BASE_BOOKING.catName} — ${BASE_BOOKING.bookingCode}`)).toBeTruthy()
    );
    expect(screen.getByText(/Menunggu Antrian/)).toBeTruthy();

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
