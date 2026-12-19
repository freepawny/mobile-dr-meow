import * as Linking from 'expo-linking';
import { callPhone, openWhatsApp } from '@/services/telephonyService';

jest.mock('expo-linking', () => ({
  canOpenURL: jest.fn(),
  openURL: jest.fn(),
}));

describe('telephonyService', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    jest.mocked(Linking.canOpenURL).mockResolvedValue(true);
    jest.mocked(Linking.openURL).mockResolvedValue(true);
  });

  it('normalizes local numbers and opens the phone dialer', async () => {
    const result = await callPhone('(0878) 7737-3987');

    expect(result).toEqual({ ok: true, data: undefined });
    expect(Linking.canOpenURL).toHaveBeenCalledWith('tel:6287877373987');
    expect(Linking.openURL).toHaveBeenCalledWith('tel:6287877373987');
  });

  it('returns an explicit error when the dialer cannot be opened', async () => {
    jest.mocked(Linking.canOpenURL).mockResolvedValue(false);

    const result = await callPhone('087877373987');

    expect(result).toMatchObject({
      ok: false,
      error: { code: 'DIALER_UNAVAILABLE' },
    });
    expect(Linking.openURL).not.toHaveBeenCalled();
  });

  it('encodes the WhatsApp message and returns an explicit unavailable error', async () => {
    const success = await openWhatsApp('0812 3456 7890', 'Halo, jadwal grooming?');

    expect(success).toEqual({ ok: true, data: undefined });
    expect(Linking.canOpenURL).toHaveBeenCalledWith(
      'https://wa.me/6281234567890?text=Halo%2C%20jadwal%20grooming%3F'
    );

    jest.mocked(Linking.canOpenURL).mockResolvedValue(false);
    const unavailable = await openWhatsApp('0812 3456 7890', 'Halo');

    expect(unavailable).toMatchObject({
      ok: false,
      error: { code: 'WHATSAPP_UNAVAILABLE' },
    });
    expect(Linking.openURL).toHaveBeenCalledTimes(1);
  });

  it('rejects invalid numbers without attempting to open a URL', async () => {
    const result = await callPhone('');

    expect(result).toMatchObject({
      ok: false,
      error: { code: 'INVALID_PHONE' },
    });
    expect(Linking.canOpenURL).not.toHaveBeenCalled();
    expect(Linking.openURL).not.toHaveBeenCalled();

    const invalidWa = await openWhatsApp('', 'Halo');
    expect(invalidWa).toMatchObject({
      ok: false,
      error: { code: 'INVALID_PHONE' },
    });
  });

  it('returns an error cleanly when Linking.openURL throws during call or WhatsApp launch', async () => {
    const errorSpy = jest.spyOn(console, 'error').mockImplementation(() => {});
    jest.mocked(Linking.canOpenURL).mockResolvedValue(true);
    jest.mocked(Linking.openURL).mockRejectedValue(new Error('Intent failed'));

    const phoneResult = await callPhone('081234567890');
    const waResult = await openWhatsApp('081234567890', 'Halo');
    errorSpy.mockRestore();

    expect(phoneResult.ok).toBe(false);
    expect(waResult.ok).toBe(false);
  });
});
