/**
 * @file Kartu pengambilan dan pratinjau foto bukti tugas internal pada layar SCR-06.
 * @layer Components
 */

import { Image, Text, View } from 'react-native';
import { AppButton } from '@/components/common/AppButton';
import { commonStyles } from '@/styles/commonStyles';
import { internalStyles } from '@/styles/internalStyles';
import type { InternalRole } from '@/types';

/** Properti input untuk kartu foto bukti pada SCR-06. */
export interface TaskPhotoCardProps {
  role: InternalRole;
  previewPhotoUri: string | null;
  isUploadingPhoto: boolean;
  onOpenCamera: () => void;
}

/**
 * Menampilkan tombol buka modal kamera dan pratinjau foto bukti (signed URL atau foto lokal offline).
 * @param props Peran aktif, URI pratinjau foto, status unggah, dan callback buka kamera.
 * @returns Kartu dokumentasi foto bukti yang aksesibel.
 */
export function TaskPhotoCard({
  role,
  previewPhotoUri,
  isUploadingPhoto,
  onOpenCamera,
}: TaskPhotoCardProps) {
  return (
    <View style={commonStyles.card}>
      <Text style={commonStyles.sectionTitle} accessibilityRole="header" allowFontScaling>
        {role === 'driver' ? 'Foto Serah-Terima' : 'Foto Kondisi Awal'}
      </Text>
      <AppButton
        label="Ambil Foto Bukti"
        variant="outline"
        accessibilityLabel="Buka kamera untuk mengambil foto bukti"
        loading={isUploadingPhoto}
        disabled={isUploadingPhoto}
        onPress={onOpenCamera}
      />
      {previewPhotoUri ? (
        <Image
          source={{ uri: previewPhotoUri }}
          accessibilityLabel="Pratinjau foto bukti tugas"
          style={internalStyles.photoPreview}
          resizeMode="contain"
        />
      ) : (
        <Text style={commonStyles.secondaryText} allowFontScaling>
          Belum ada foto bukti terpasang.
        </Text>
      )}
    </View>
  );
}
