/**
 * @file Layar SCR-05 (Daftar Tugas Cabang) dengan filter status, banner offline & sinkronisasi.
 * @layer App
 */

import { router } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AppButton } from '@/components/common/AppButton';
import { InternalTaskCard } from '@/components/internal/InternalTaskCard';
import { COLORS } from '@/constants/theme';
import { useInternalTaskList } from '@/hooks/useInternalTaskList';
import { commonStyles } from '@/styles/commonStyles';
import { internalStyles } from '@/styles/internalStyles';
import type { InternalTaskDTO } from '@/types';

type TaskStatusFilter = 'all' | 'waiting' | 'process' | 'ready';

const STATUS_FILTERS: readonly { id: TaskStatusFilter; label: string }[] = [
  { id: 'all', label: 'Semua' },
  { id: 'waiting', label: 'Menunggu' },
  { id: 'process', label: 'Proses' },
  { id: 'ready', label: 'Siap' },
];

/**
 * Menampilkan daftar tugas cabang terfilter RLS dengan banner offline, filter chip, dan sinkronisasi.
 * @returns Layar SCR-05 yang aksesibel.
 */
export default function InternalTasksScreen() {
  const [statusFilter, setStatusFilter] = useState<TaskStatusFilter>('all');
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

  const filteredTasks = useMemo(() => {
    return tasks.filter((item) => {
      if (statusFilter === 'waiting') {
        return item.groomingStatus === 'waiting';
      }
      if (statusFilter === 'ready') {
        return item.groomingStatus === 'ready';
      }
      if (statusFilter === 'process') {
        return item.groomingStatus === 'bathing' || item.groomingStatus === 'drying_finishing';
      }
      return true;
    });
  }, [statusFilter, tasks]);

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
    <View style={{ gap: 12 }}>
      <View style={[commonStyles.topbar, { paddingHorizontal: 0, paddingBottom: 0 }]}>
        <View style={commonStyles.topbarTitleGroup}>
          <Text style={commonStyles.topbarTitle} accessibilityRole="header" allowFontScaling>
            Daftar Tugas Cabang
          </Text>
          <Text style={commonStyles.topbarSubtitle} allowFontScaling>
            {filteredTasks.length} tugas ditampilkan
          </Text>
        </View>
        <Pressable
          onPress={() => void handleLogout()}
          disabled={isLoggingOut}
          accessibilityRole="button"
          accessibilityLabel="Logout dari portal internal"
          style={commonStyles.portalChip}>
          <Text style={[commonStyles.portalChipText, { color: COLORS.status.dangerText }]}>
            {isLoggingOut ? 'Keluar…' : 'Logout'}
          </Text>
        </Pressable>
      </View>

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
          <AppButton
            label="Sinkronkan Antrean"
            variant="dark"
            loading={isSyncing}
            accessibilityLabel="Sinkronkan antrean tugas"
            onPress={() => void handleSync()}
          />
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

      <View style={internalStyles.filterChipsRow}>
        {STATUS_FILTERS.map((fl) => {
          const isActive = statusFilter === fl.id;
          return (
            <Pressable
              key={fl.id}
              onPress={() => setStatusFilter(fl.id)}
              accessibilityRole="button"
              accessibilityLabel={`Filter status ${fl.label}`}
              accessibilityState={{ selected: isActive }}
              style={[
                internalStyles.filterChip,
                isActive ? internalStyles.filterChipActive : null,
              ]}>
              <Text
                style={[
                  internalStyles.filterChipText,
                  isActive ? internalStyles.filterChipTextActive : null,
                ]}>
                {fl.label}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );

  return (
    <SafeAreaView style={commonStyles.screen} edges={['top', 'bottom']}>
      <FlatList
        contentContainerStyle={internalStyles.listContent}
        data={filteredTasks}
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
                  : 'Belum ada tugas untuk filter cabang ini.'}
              </Text>
            </View>
          )
        }
      />
    </SafeAreaView>
  );
}
