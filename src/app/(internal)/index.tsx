/**
 * @file Daftar tugas operasional internal cabang untuk SCR-05.
 * @layer App
 */

import { router } from 'expo-router';
import { useCallback } from 'react';
import { ActivityIndicator, FlatList, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AppButton } from '@/components/common/AppButton';
import { InternalTaskCard } from '@/components/internal/InternalTaskCard';
import { COLORS } from '@/constants/theme';
import { useInternalTaskList } from '@/hooks/useInternalTaskList';
import { commonStyles } from '@/styles/commonStyles';
import { internalStyles } from '@/styles/internalStyles';
import type { InternalTaskDTO } from '@/types';

/**
 * Menampilkan daftar tugas cabang terfilter RLS dengan banner offline, sinkronisasi, dan logout.
 * @returns Layar SCR-05 yang aksesibel.
 */
export default function InternalTasksScreen() {
  const {
    tasks,
    isLoading,
    isOffline,
    errorMessage,
    queuedCount,
    isSyncing,
    syncError,
    isLoggingOut,
    reloadTasks,
    handleSync,
    handleLogout,
  } = useInternalTaskList();

  const handleOpenDetail = useCallback((taskId: string) => {
    router.push({ pathname: '/(internal)/task/[id]', params: { id: taskId } });
  }, []);

  const renderTask = useCallback(
    ({ item }: { item: InternalTaskDTO }) => (
      <InternalTaskCard task={item} onOpenDetail={handleOpenDetail} />
    ),
    [handleOpenDetail]
  );

  const listHeader = (
    <View style={commonStyles.scrollContent}>
      <Text style={commonStyles.title} accessibilityRole="header" allowFontScaling>
        Daftar Tugas Cabang
      </Text>

      {isOffline || queuedCount > 0 ? (
        <View
          accessible
          style={internalStyles.warningBox}
          accessibilityRole="alert"
          accessibilityLiveRegion="polite">
          <Text style={internalStyles.warningBoxText} allowFontScaling>
            {isOffline
              ? 'Koneksi offline atau tidak stabil.'
              : 'Ada pembaruan menunggu sinkronisasi.'}
          </Text>
          <Text style={commonStyles.secondaryText} allowFontScaling>
            Antrean tertunda: {queuedCount} item
          </Text>
        </View>
      ) : null}

      {errorMessage ? (
        <View
          accessible
          style={internalStyles.dangerBox}
          accessibilityRole="alert"
          accessibilityLiveRegion="polite">
          <Text style={internalStyles.dangerBoxText} allowFontScaling>
            {errorMessage}
          </Text>
          <AppButton
            label="Coba Lagi"
            variant="outline"
            accessibilityLabel="Coba muat ulang daftar tugas"
            loading={isLoading}
            onPress={reloadTasks}
          />
        </View>
      ) : null}

      {syncError ? (
        <Text style={internalStyles.dangerBoxText} accessibilityLiveRegion="polite" allowFontScaling>
          {syncError}
        </Text>
      ) : null}

      <View style={internalStyles.actionRow}>
        <View style={internalStyles.actionButtonFlex}>
          <AppButton
            label="Sinkronkan Antrean"
            loading={isSyncing}
            accessibilityLabel="Sinkronkan antrean tugas"
            onPress={() => void handleSync()}
          />
        </View>
        <View style={internalStyles.actionButtonFlex}>
          <AppButton
            label="Logout"
            variant="outline"
            loading={isLoggingOut}
            accessibilityLabel="Logout dari portal internal"
            onPress={() => void handleLogout()}
          />
        </View>
      </View>
    </View>
  );

  return (
    <SafeAreaView style={commonStyles.screen} edges={['bottom']}>
      <FlatList
        contentContainerStyle={internalStyles.listContent}
        data={tasks}
        keyExtractor={(item) => item.id}
        renderItem={renderTask}
        ListHeaderComponent={listHeader}
        ListEmptyComponent={
          isLoading ? (
            <View style={commonStyles.card} accessibilityLabel="Memuat daftar tugas">
              <ActivityIndicator color={COLORS.primary} accessibilityLabel="Sedang memuat" />
              <Text style={commonStyles.secondaryText} allowFontScaling>
                Memuat daftar tugas...
              </Text>
            </View>
          ) : (
            <View style={commonStyles.card} accessibilityLiveRegion="polite">
              <Text style={commonStyles.bodyText} allowFontScaling>
                {errorMessage
                  ? 'Tugas belum dapat ditampilkan.'
                  : 'Belum ada tugas untuk cabang ini.'}
              </Text>
            </View>
          )
        }
      />
    </SafeAreaView>
  );
}
