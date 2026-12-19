import { CUSTOMER_FORM_RULES } from '@/constants/customerOptions';
import {
  isCustomerPhoneValid,
  isValidBookingDate,
  normalizeCustomerPhone,
} from '@/utils/customerBooking';

describe('customerBooking.isValidBookingDate', () => {
  it('menerima tanggal kalender yang benar', () => {
    expect(isValidBookingDate('2026-12-04')).toBe(true);
    expect(isValidBookingDate('2024-02-29')).toBe(true);
  });

  it('menolak tanggal mustahil walau formatnya benar', () => {
    expect(isValidBookingDate('2026-02-30')).toBe(false);
    expect(isValidBookingDate('2023-02-29')).toBe(false);
    expect(isValidBookingDate('2026-04-31')).toBe(false);
  });

  it('menolak format dan bulan di luar rentang', () => {
    expect(isValidBookingDate('2026-13-01')).toBe(false);
    expect(isValidBookingDate('2026-1-01')).toBe(false);
    expect(isValidBookingDate('04-12-2026')).toBe(false);
    expect(isValidBookingDate('')).toBe(false);
  });

  it('mentoleransi spasi di awal dan akhir string', () => {
    expect(isValidBookingDate(' 2026-12-05 ')).toBe(true);
  });
});

describe('customerBooking.normalizeCustomerPhone', () => {
  it('mengambil hanya digit dari nomor yang diformat pengguna', () => {
    expect(normalizeCustomerPhone('(0812) 3456-7890')).toBe('081234567890');
    expect(normalizeCustomerPhone('+62 812 3456 7890')).toBe('6281234567890');
  });

  it('mengembalikan string kosong bila tidak ada digit', () => {
    expect(normalizeCustomerPhone('---')).toBe('');
  });
});

describe('customerBooking.isCustomerPhoneValid', () => {
  it('menolak nomor di bawah batas minimum digit', () => {
    const belowMinimum = '0'.repeat(CUSTOMER_FORM_RULES.PHONE_MIN_DIGITS - 1);
    expect(isCustomerPhoneValid(belowMinimum)).toBe(false);
  });

  it('menerima nomor tepat pada batas minimum digit', () => {
    const atMinimum = '0'.repeat(CUSTOMER_FORM_RULES.PHONE_MIN_DIGITS);
    expect(isCustomerPhoneValid(atMinimum)).toBe(true);
  });

  it('mengabaikan pemisah non-digit saat menghitung panjang nomor', () => {
    expect(isCustomerPhoneValid('0812-3456-78')).toBe(true);
    expect(isCustomerPhoneValid('0812-345')).toBe(false);
  });
});
