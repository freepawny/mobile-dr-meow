/**
 * @file Detail tugas internal role-adaptive dengan PrecisionDial suhu & modal kamera (SCR-06).
 * @layer App
 */

import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AppButton } from '@/components/common/AppButton';
import { CameraCaptureModal } from '@/components/common/CameraCaptureModal';
import { DriverTaskSection } from '@/components/internal/DriverTaskSection';
import { StaffScreeningSection } from '@/components/internal/StaffScreeningSection';
import { TaskPhotoCard } from '@/components/internal/TaskPhotoCard';
import { BRANCHES } from '@/constants/businessRules';
import { SERVICE_METHOD_LABELS } from '@/constants/customerOptions';
import { COLORS } from '@/constants/theme';
import { useInternalTaskDetail } from '@/hooks/useInternalTaskDetail';
import { commonStyles } from '@/styles/commonStyles';
import { internalStyles } from '@/styles/internalStyles';

/**
 * Menampilkan detail tugas, skrining klinis/antar-jemput role-adaptive, dan modal kamera.
 * @returns Layar detail SCR-06.
 */
export default function InternalTaskDetailScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const detail = useInternalTaskDetail(id);

  const handleBack = () => {
    if (router.canGoBack()) {
      router.back();
      return;
    }
    router.replace('/(internal)');
  };

  if (detail.isChecking || detail.isLoading) {
    return (
      <SafeAreaView style={commonStyles.screen} edges={['top', 'bottom']}>
        <View style={[commonStyles.card, { margin: 16 }]} accessibilityLabel="Memuat detail tugas">
          <ActivityIndicator color={COLORS.primary} accessibilityLabel="Sedang memuat" />
          <Text style={commonStyles.secondaryText} allowFontScaling>
            Memuat detail tugas...
          </Text>
        </View>
      </SafeAreaView>
    );
  }

  if (!detail.isAuthorized || !detail.role) {
    return (
      <SafeAreaView style={commonStyles.screen} edges={['top', 'bottom']}>
        <View style={[commonStyles.card, { margin: 16 }]} accessibilityLiveRegion="polite">
          <Text style={commonStyles.bodyText} allowFontScaling>
            Mengarahkan ke halaman login...
          </Text>
        </View>
      </SafeAreaView>
    );
  }

  if (!detail.task) {
    return (
      <SafeAreaView style={commonStyles.screen} edges={['top', 'bottom']}>
        <View style={commonStyles.scrollContentNoDock}>
          <View style={commonStyles.card} accessibilityLiveRegion="polite">
            <Text style={commonStyles.title} accessibilityRole="header" allowFontScaling>
              {detail.errorMessage?.includes('tidak ditemukan')
                ? 'Tugas Tidak Ditemukan'
                : 'Gagal Memuat Tugas'}
            </Text>
            <Text style={commonStyles.bodyText} allowFontScaling>
              {detail.errorMessage ?? 'Data tugas tidak tersedia.'}
            </Text>
            <AppButton
              label="Coba Lagi"
              variant="outline"
              accessibilityLabel="Coba muat ulang detail tugas"
              loading={detail.isLoading}
              onPress={detail.reloadTask}
            />
          </View>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={commonStyles.screen} edges={['top', 'bottom']}>
      <KeyboardAvoidingView
        style={commonStyles.flexContainer}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
        <View style={commonStyles.topbar}>
          <Pressable
            onPress={handleBack}
            accessibilityRole="button"
            accessibilityLabel="Kembali ke daftar tugas"
            style={commonStyles.circleIconBtn}>
            <Ionicons name="chevron-back" size={20} color={COLORS.textPrimary} />
          </Pressable>
          <View style={commonStyles.topbarTitleGroup}>
            <Text style={[commonStyles.topbarTitle, { fontSize: 18 }]} accessibilityRole="header">
              Detail Tugas {detail.task.bookingCode}
            </Text>
            <Text style={commonStyles.topbarSubtitle}>
              {detail.role === 'driver' ? 'Mode Driver Kurir' : 'Mode Staf Klinik'}
            </Text>
          </View>
          <View style={[commonStyles.pill, commonStyles.pillInfo]}>
            <Text style={commonStyles.pillTextInfo}>
              {BRANCHES[detail.task.branchId].name.replace('Cabang ', '')}
            </Text>
          </View>
        </View>

        <ScrollView
          contentContainerStyle={commonStyles.scrollContentNoDock}
          keyboardShouldPersistTaps="handled">
          {detail.errorMessage ? (
            <View
              accessible
              style={internalStyles.dangerBox}
              accessibilityRole="alert"
              accessibilityLiveRegion="polite">
              <Text style={internalStyles.dangerBoxText} allowFontScaling>
                {detail.errorMessage}
              </Text>
            </View>
          ) : null}

          {detail.successMessage ? (
            <View style={internalStyles.successBox} accessibilityLiveRegion="polite">
              <Text style={internalStyles.successBoxText} allowFontScaling>
                {detail.successMessage}
              </Text>
            </View>
          ) : null}

          <View style={commonStyles.card}>
            <View style={internalStyles.summaryHeaderRow}>
              <View style={{ flex: 1 }}>
                <Text style={commonStyles.sectionTitle} allowFontScaling>
                  {detail.task.catName} ({detail.task.weightCategory.replace('_', '/')})
                </Text>
                <Text style={commonStyles.secondaryText} allowFontScaling>
                  Jadwal: {detail.task.bookingDate}, {detail.task.timeSlot}
                </Text>
              </View>
              <View style={[commonStyles.pill, commonStyles.pillInfo]}>
                <Text style={commonStyles.pillTextInfo}>
                  {SERVICE_METHOD_LABELS[detail.task.serviceMethod]}
                </Text>
              </View>
            </View>
          </View>

          {detail.role === 'driver' ? (
            <DriverTaskSection
              task={detail.task}
              driverTaskEligible={detail.driverTaskEligible}
              nextDispatchStatus={detail.nextDispatchStatus}
              notesInput={detail.notesInput}
              onNotesChange={detail.setNotesInput}
              isSubmitting={detail.isSubmitting}
              onAdvanceStatus={(status) => void detail.handleUpdateStatus(status)}
            />
          ) : (
            <StaffScreeningSection
              task={detail.task}
              selectedTemperament={detail.selectedTemperament}
              onTemperamentChange={detail.setSelectedTemperament}
              temperatureInput={detail.temperatureInput}
              onTemperatureChange={detail.setTemperatureInput}
              showTemperatureWarning={detail.showTemperatureWarning}
              notesInput={detail.notesInput}
              onNotesChange={detail.setNotesInput}
              nextGroomingStatus={detail.nextGroomingStatus}
              isSubmitting={detail.isSubmitting}
              onAdvanceStatus={(status) => void detail.handleUpdateStatus(status)}
            />
          )}

          <TaskPhotoCard
            role={detail.role}
            previewPhotoUri={detail.previewPhotoUri}
            isUploadingPhoto={detail.isUploadingPhoto}
            onOpenCamera={detail.openCamera}
          />
        </ScrollView>
      </KeyboardAvoidingView>

      <CameraCaptureModal
        visible={detail.isCameraVisible}
        onClose={detail.closeCamera}
        onCapture={detail.handleCapturePhoto}
      />
    </SafeAreaView>
  );
}
