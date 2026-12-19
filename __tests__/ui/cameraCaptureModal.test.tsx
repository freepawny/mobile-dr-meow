import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { AppState, type AppStateStatus } from 'react-native';
import { PermissionStatus } from 'expo';
import { useCameraPermissions } from 'expo-camera';
import { CAMERA_CONFIG } from '@/constants/config';
import { useDeviceStability } from '@/hooks/useDeviceStability';
import { CameraCaptureModal } from '@/components/common/CameraCaptureModal';

const mockTakePictureAsync = jest.fn(async () => ({
  uri: 'file:///captured-photo.jpg',
}));
let capturedCameraProps: { onCameraReady?: () => void } = {};

jest.mock('expo-camera', () => {
  const React = require('react');
  const MockCameraView = React.forwardRef(
    (props: { onCameraReady?: () => void }, ref: unknown) => {
      capturedCameraProps = props;
      React.useImperativeHandle(ref, () => ({
        takePictureAsync: mockTakePictureAsync,
      }));
      return null;
    }
  );
  MockCameraView.displayName = 'MockCameraView';
  return {
    CameraView: MockCameraView,
    useCameraPermissions: jest.fn(),
  };
});

jest.mock('@/hooks/useDeviceStability', () => ({
  useDeviceStability: jest.fn(),
}));

describe('CameraCaptureModal', () => {
  let appStateListener: ((state: AppStateStatus) => void) | undefined;

  beforeEach(() => {
    jest.clearAllMocks();
    appStateListener = undefined;
    Object.defineProperty(AppState, 'currentState', {
      value: 'active',
      writable: true,
      configurable: true,
    });
    jest
      .spyOn(AppState, 'addEventListener')
      .mockImplementation((_type, listener) => {
        appStateListener = listener;
        return { remove: jest.fn() };
      });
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

  it('shows permission prompt when camera permission is denied and triggers requestPermission', async () => {
    const requestPermission = jest.fn(async () => ({
      granted: true,
      canAskAgain: true,
      expires: 'never' as const,
      status: PermissionStatus.GRANTED,
    }));
    jest.mocked(useCameraPermissions).mockReturnValue([
      {
        granted: false,
        canAskAgain: true,
        expires: 'never',
        status: PermissionStatus.DENIED,
      },
      requestPermission,
      jest.fn(),
    ]);

    await render(
      <CameraCaptureModal visible onCapture={jest.fn()} onClose={jest.fn()} />
    );

    expect(
      screen.getByText('Izin kamera diperlukan untuk mengambil foto langsung.')
    ).toBeTruthy();
    expect(
      screen.getByRole('button', { name: 'Ambil foto' }).props.accessibilityState
    ).toMatchObject({ disabled: true });

    await fireEvent.press(
      screen.getByRole('button', { name: 'Izinkan akses kamera' })
    );
    expect(requestPermission).toHaveBeenCalledTimes(1);
  });

  it('pauses camera and stability tracking when AppState moves to background', async () => {
    await render(
      <CameraCaptureModal visible onCapture={jest.fn()} onClose={jest.fn()} />
    );
    expect(useDeviceStability).toHaveBeenLastCalledWith(true);

    await act(async () => {
      appStateListener?.('background');
    });
    expect(useDeviceStability).toHaveBeenLastCalledWith(false);
  });

  it('enables live capture when camera is ready and device is stable', async () => {
    jest.mocked(useDeviceStability).mockReturnValue({
      isStable: true,
      isAvailable: true,
      magnitudeDeviation: 0.01,
      errorMessage: null,
    });
    const onCapture = jest.fn();
    const onClose = jest.fn();

    await render(
      <CameraCaptureModal visible onCapture={onCapture} onClose={onClose} />
    );

    await act(async () => {
      capturedCameraProps.onCameraReady?.();
    });

    const captureButton = screen.getByRole('button', { name: 'Ambil foto' });
    expect(captureButton.props.accessibilityState).toMatchObject({ disabled: false });

    await fireEvent.press(captureButton);

    await waitFor(() => {
      expect(mockTakePictureAsync).toHaveBeenCalledTimes(1);
      expect(onCapture).toHaveBeenCalledWith('file:///captured-photo.jpg');
      expect(onClose).toHaveBeenCalledTimes(1);
    });
  });
});
