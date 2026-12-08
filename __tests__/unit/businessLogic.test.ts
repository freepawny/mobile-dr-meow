import { BRANCHES, CLINICAL_TEMP_RANGE } from '@/constants/businessRules';
import type { GeoLocation } from '@/types';
import {
  calculateDeliveryFee,
  calculateDistanceKm,
  isFridayBlocked,
  isTempNormal,
  normalizePhoneTo62,
} from '@/utils/businessLogic';

const SUKUN = BRANCHES.sukun.coordinates;
const PAKIS = BRANCHES.pakis.coordinates;

describe('businessLogic.isFridayBlocked', () => {
  it('menolak hari Jumat dan menerima hari lain pada format YYYY-MM-DD', () => {
    expect(isFridayBlocked('2026-12-04')).toBe(true);
    expect(isFridayBlocked('2026-12-11')).toBe(true);
    expect(isFridayBlocked('2025-01-03')).toBe(true);
    expect(isFridayBlocked('2026-12-05')).toBe(false);
    expect(isFridayBlocked('2026-12-06')).toBe(false);
  });

  it('tahan terhadap pergeseran zona waktu karena memakai kalender UTC untuk format tanggal', () => {
    const originalTimezone = process.env.TZ;
    process.env.TZ = 'Pacific/Kiritimati';

    try {
      expect(isFridayBlocked('2026-12-04')).toBe(true);
      expect(isFridayBlocked('2026-12-05')).toBe(false);
    } finally {
      if (originalTimezone === undefined) {
        delete process.env.TZ;
      } else {
        process.env.TZ = originalTimezone;
      }
    }
  });

  it('mengembalikan false untuk string yang bukan tanggal', () => {
    expect(isFridayBlocked('')).toBe(false);
    expect(isFridayBlocked('bukan-tanggal')).toBe(false);
  });
});

describe('businessLogic.isTempNormal', () => {
  it('menerima batas klinis 37.8 dan 39.2 secara inklusif', () => {
    expect(isTempNormal(CLINICAL_TEMP_RANGE.MIN)).toBe(true);
    expect(isTempNormal(CLINICAL_TEMP_RANGE.MAX)).toBe(true);
    expect(isTempNormal(38.5)).toBe(true);
  });

  it('menolak suhu di luar rentang klinis', () => {
    expect(isTempNormal(37.7)).toBe(false);
    expect(isTempNormal(39.3)).toBe(false);
    expect(isTempNormal(Number.NaN)).toBe(false);
  });
});

describe('businessLogic.calculateDistanceKm', () => {
  it('menghasilkan 0 untuk titik yang sama', () => {
    expect(calculateDistanceKm(SUKUN, SUKUN)).toBe(0);
  });

  it('menghitung jarak Sukun ke Pakis dengan pembulatan dua desimal', () => {
    expect(calculateDistanceKm(SUKUN, PAKIS)).toBeCloseTo(8.46, 2);
    expect(calculateDistanceKm(PAKIS, SUKUN)).toBeCloseTo(8.46, 2);
  });

  it('simetris untuk dua titik berbeda', () => {
    const origin: GeoLocation = { latitude: -7.9784, longitude: 112.6318 };
    expect(calculateDistanceKm(origin, PAKIS)).toBeCloseTo(
      calculateDistanceKm(PAKIS, origin),
      5
    );
  });
});

describe('businessLogic.calculateDeliveryFee', () => {
  it('tidak memungut ongkir untuk jarak 0 atau negatif', () => {
    expect(calculateDeliveryFee(0)).toBe(0);
    expect(calculateDeliveryFee(-1.5)).toBe(0);
  });

  it('memetakan zona 1 sampai 4 sesuai skema radius', () => {
    expect(calculateDeliveryFee(4)).toBe(5000);
    expect(calculateDeliveryFee(4.01)).toBe(10000);
    expect(calculateDeliveryFee(5)).toBe(10000);
    expect(calculateDeliveryFee(5.01)).toBe(15000);
    expect(calculateDeliveryFee(7)).toBe(15000);
  });

  it('menambahkan tarif per kilometer setelah zona 3', () => {
    expect(calculateDeliveryFee(7.5)).toBe(17500);
    expect(calculateDeliveryFee(8)).toBe(17500);
    expect(calculateDeliveryFee(9.65)).toBe(22500);
  });
});

describe('businessLogic.normalizePhoneTo62', () => {
  it('mengubah nomor lokal 08 menjadi prefiks 62', () => {
    expect(normalizePhoneTo62('0812-3456-7890')).toBe('6281234567890');
  });

  it('mempertahankan nomor yang sudah berprefiks 62', () => {
    expect(normalizePhoneTo62('6281234567890')).toBe('6281234567890');
  });

  it('menambahkan prefiks 62 pada nomor tanpa 0 di depan', () => {
    expect(normalizePhoneTo62('812 3456 7890')).toBe('6281234567890');
  });

  it('membuang seluruh karakter non-digit sebelum menambahkan prefiks', () => {
    expect(normalizePhoneTo62('(0812) 3456-7890')).toBe('6281234567890');
  });

  // TEMUAN-01 (lihat docs/testing/02-unit-ui-a11y-test-report.md):
  // input tanpa digit tetap menghasilkan prefiks "62" tanpa nomor.
  it('mendokumentasikan perilaku input tanpa digit sebagai temuan', () => {
    expect(normalizePhoneTo62('---')).toBe('62');
  });
});
