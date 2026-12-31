/**
 * @file Komponen BottomSheetModal native dengan backdrop dismiss dan grab handle atas.
 * @layer Components
 */

import type { ReactNode } from 'react';
import { Modal, Pressable, ScrollView, View } from 'react-native';
import { commonStyles } from '@/styles/commonStyles';

/** Properti input untuk komponen BottomSheetModal. */
export interface BottomSheetModalProps {
  visible: boolean;
  onClose: () => void;
  children: ReactNode;
  accessibilityLabel?: string;
}

/**
 * Sheet modal yang muncul halus dari bawah dengan pegangan atas dan tutup via tap backdrop.
 * @param props Status tampil, callback tutup, dan konten di dalam sheet.
 * @returns Komponen Modal React Native aksesibel.
 */
export function BottomSheetModal({
  visible,
  onClose,
  children,
  accessibilityLabel,
}: BottomSheetModalProps) {
  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
      accessibilityViewIsModal>
      <View style={commonStyles.sheetBackdrop} accessibilityLabel={accessibilityLabel}>
        <Pressable
          style={commonStyles.sheetBackdropTouch}
          accessibilityRole="button"
          accessibilityLabel="Tutup panel"
          onPress={onClose}
        />
        <View style={commonStyles.sheetPanel}>
          <View style={commonStyles.sheetGrab} />
          <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
            {children}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}
