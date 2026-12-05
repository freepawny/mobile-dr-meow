import { fireEvent, render, screen } from '@testing-library/react-native';
import { AppButton } from '@/components/common/AppButton';
import {
  calculateDeliveryFee,
  isFridayBlocked,
  isTempNormal,
} from '@/utils/businessLogic';

describe('Fase 0 Smoke Test: Jest + RNTL + Business Logic', () => {
  it('memvalidasi aturan bisnis dasar tanpa error', () => {
    expect(isFridayBlocked('2026-12-04')).toBe(true);
    expect(isFridayBlocked('2026-12-05')).toBe(false);
    expect(isTempNormal(38.5)).toBe(true);
    expect(isTempNormal(39.8)).toBe(false);
    expect(calculateDeliveryFee(4)).toBe(5000);
  });

  it('merender AppButton dengan prop aksesibilitas dan menangani press', async () => {
    const onPress = jest.fn();
    await render(<AppButton label="Uji Tombol" onPress={onPress} />);

    const button = screen.getByRole('button', { name: 'Uji Tombol' });
    expect(button).toBeTruthy();

    await fireEvent.press(button);
    expect(onPress).toHaveBeenCalledTimes(1);
  });
});
