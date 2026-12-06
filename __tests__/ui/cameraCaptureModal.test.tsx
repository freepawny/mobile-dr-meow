import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { PermissionStatus } from 'expo';
import { useCameraPermissions } from 'expo-camera';
import { CAMERA_CONFIG } from '@/constants/config';
import { useDeviceStability } from '@/hooks/useDeviceStability';
import { CameraCaptureModal } from '@/components/common/CameraCaptureModal';

jest.mock('expo-camera', () => ({
  CameraView: jest.fn(() => null),
  useCameraPermissions: jest.fn(),
}));

jest.mock('@/hooks/useDeviceStability', () => ({
  useDeviceStability: jest.fn(),
}));

describe('CameraCaptureModal', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    jest.mocked(useCameraPermissions).mockReturnValue([
      {
        granted: true,
        canAskAgain: true,
        expires: 'never',
        status: PermissionStatus.GRANTED,
      },
      jest.fn(),
      jest.fn(),
    ]);
    jest.mocked(useDeviceStability).mockReturnValue({
      isStable: false,
      isAvailable: true,
      magnitudeDeviation: 0.2,
      errorMessage: null,
    });
  });

  it('disables live capture when the phone is unstable and passes the mock PNG on selection', async () => {
    const onCapture = jest.fn();
    const onClose = jest.fn();
    await render(
      <CameraCaptureModal visible onCapture={onCapture} onClose={onClose} />
    );

    const captureButton = screen.getByRole('button', { name: 'Ambil foto' });
    expect(captureButton.props.accessibilityState).toMatchObject({ disabled: true });

    await fireEvent.press(captureButton);
    expect(onCapture).not.toHaveBeenCalled();

    await fireEvent.press(
      screen.getByRole('button', { name: 'Pilih foto simulasi' })
    );

    await waitFor(() => {
      expect(onCapture).toHaveBeenCalledWith(CAMERA_CONFIG.MOCK_PHOTO_DATA_URI);
      expect(onClose).toHaveBeenCalledTimes(1);
    });
  });
});
