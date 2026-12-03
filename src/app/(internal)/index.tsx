/**
 * @file Daftar tugas operasional internal untuk SCR-05.
 * @layer App
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Alert, FlatList, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router, type Href } from 'expo-router';
import { AppButton } from '@/components/common/AppButton';
import { useAuth } from '@/contexts/AuthContext';
import { sendQueuedTaskUpdate, fetchBranchTasks } from '@/services/taskService';
import { callPhone } from '@/services/telephonyService';
import { useAppLifecycle } from '@/hooks/useAppLifecycle';
import { commonStyles } from '@/styles/commonStyles';
import { internalStyles } from '@/styles/internalStyles';
import type { InternalTaskDTO } from '@/types';

/**
 * Menampilkan daftar tugas cabang dengan status jaringan dan sinkronisasi antrean.
 * @returns Layar SCR-05.
 */
export default function InternalTasksScreen() {
  const { signOutLocal, revalidateSession } = useAuth();
  const [tasks, setTasks] = useState<InternalTaskDTO[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isOffline, setIsOffline] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const isMountedRef = useRef(false);
  const wasSyncingRef = useRef(false);

  const revalidateProfile = useCallback(async (): Promise<void> => {
    await revalidateSession();
  }, [revalidateSession]);

  const lifecycle = useAppLifecycle({
    sendQueuedUpdate: sendQueuedTaskUpdate,
    onRevalidate: revalidateProfile,
  });
  const { queuedCount, isSyncing, syncError, syncNow } = lifecycle;

  const loadTasks = useCallback(async (): Promise<void> => {
    try {
      setIsLoading(true);
      setErrorMessage(null);
      const result = await fetchBranchTasks();
      if (!isMountedRef.current) {
        return;
      }

      if (!result.ok) {
        setErrorMessage(result.error.message);
        setIsOffline(
          ['OFFLINE', 'NETWORK_ERROR', 'TIMEOUT', 'HTTP_408'].includes(result.error.code) ||
            result.error.status === 408
        );
        return;
      }

      setTasks(result.data);
      setIsOffline(false);
    } catch {
      console.error('[SCR-05.loadTasks]', 'Gagal memuat daftar tugas.');
      if (isMountedRef.current) {
        setErrorMessage('Daftar tugas gagal dimuat. Silakan coba lagi.');
        setIsOffline(true);
      }
    } finally {
      if (isMountedRef.current) {
        setIsLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    isMountedRef.current = true;
    void loadTasks();

    return () => {
      isMountedRef.current = false;
    };
  }, [loadTasks]);

  useEffect(() => {
    if (wasSyncingRef.current && !lifecycle.isSyncing) {
      void loadTasks();
    }
    wasSyncingRef.current = lifecycle.isSyncing;
  }, [lifecycle.isSyncing, loadTasks]);

  const handleSync = useCallback(async (): Promise<void> => {
    try {
      const result = await syncNow();
      if (!result.ok) {
        if (isMountedRef.current) {
          setErrorMessage(result.error.message);
        }
      }
    } catch {
      console.error('[SCR-05.handleSync]', 'Sinkronisasi antrean gagal.');
      if (isMountedRef.current) {
        setErrorMessage('Sinkronisasi gagal. Antrean lokal tetap tersedia.');
      }
    }
  }, [syncNow]);

  const handleLogout = useCallback(async (): Promise<void> => {
    setIsLoggingOut(true);
    try {
      await signOutLocal();
    } catch {
      console.error('[SCR-05.handleLogout]', 'Gagal keluar dari sesi lokal.');
      Alert.alert('Logout gagal', 'Sesi belum dapat dihapus. Silakan coba lagi.');
    } finally {
      if (isMountedRef.current) {
        setIsLoggingOut(false);
      }
    }
  }, [signOutLocal]);

  const handleCallCustomer = useCallback(async (phone: string): Promise<void> => {
    try {
      const result = await callPhone(phone);
      if (!result.ok) {
        Alert.alert('Tidak dapat menelepon', result.error.message);
      }
    } catch (error) {
      console.error(
        '[SCR-05.handleCallCustomer]',
        error instanceof Error ? error.message : 'Gagal membuka aplikasi telepon.'
      );
      Alert.alert('Tidak dapat menelepon', 'Aplikasi telepon gagal dibuka. Silakan coba lagi.');
    }
  }, []);

  const renderTask = useCallback(
    ({ item }: { item: InternalTaskDTO }) => (
      <View style={commonStyles.card}>
        <Text style={commonStyles.sectionTitle}>{item.bookingCode}</Text>
        <Text style={commonStyles.bodyText}>Nama kucing: {item.catName}</Text>
        <Text style={commonStyles.secondaryText}>
          Pelanggan: {item.customerName} · {item.customerPhone}
        </Text>
        <Text style={commonStyles.secondaryText}>
          Jadwal: {item.bookingDate}, {item.timeSlot}
        </Text>
        <Text style={commonStyles.secondaryText}>
          Status grooming: {item.groomingStatus}
          {item.dispatchStatus ? ` · Pengiriman: ${item.dispatchStatus}` : ''}
        </Text>
        <AppButton
          label="Buka detail tugas"
          variant="outline"
          accessibilityLabel={`Buka tugas booking ${item.bookingCode}, ${item.catName}`}
          onPress={() =>
            router.push({
              pathname: '/(internal)/task/[id]',
              params: { id: item.id },
            } as Href)
          }
        />
        <AppButton
          label="Telepon customer"
          variant="outline"
          accessibilityLabel={`Telepon ${item.customerName}`}
          onPress={() => handleCallCustomer(item.customerPhone)}
        />
      </View>
    ),
    [handleCallCustomer]
  );

  const listHeader = (
    <View style={commonStyles.scrollContent}>
      <Text style={commonStyles.title} accessibilityRole="header">
        Daftar Tugas Cabang
      </Text>

      {isOffline || queuedCount > 0 ? (
        <View style={commonStyles.card} accessibilityLiveRegion="polite">
          <Text style={commonStyles.bodyText} accessibilityRole="text">
            {isOffline
              ? 'Koneksi offline atau tidak tersedia.'
              : 'Ada pembaruan menunggu sinkronisasi.'}
          </Text>
          <Text style={commonStyles.secondaryText}>Antrean tertunda: {queuedCount} item</Text>
        </View>
      ) : null}

      {errorMessage ? (
        <View style={commonStyles.card} accessibilityLiveRegion="polite">
          <Text style={commonStyles.bodyText}>{errorMessage}</Text>
          <AppButton
            label="Coba Lagi"
            variant="outline"
            accessibilityLabel="Coba muat ulang daftar tugas"
            loading={isLoading}
            onPress={() => void loadTasks()}
          />
        </View>
      ) : null}

      {syncError ? (
        <Text style={commonStyles.secondaryText} accessibilityLiveRegion="polite">
          {syncError}
        </Text>
      ) : null}

      <View style={internalStyles.actionRow}>
        <AppButton
          label="Sinkronkan Antrean"
          loading={isSyncing}
          accessibilityLabel="Sinkronkan antrean tugas"
          onPress={() => void handleSync()}
        />
      </View>

      <AppButton
        label="Logout"
        variant="outline"
        loading={isLoggingOut}
        accessibilityLabel="Logout dari portal internal"
        onPress={() => void handleLogout()}
      />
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
              <ActivityIndicator accessibilityLabel="Sedang memuat" />
              <Text style={commonStyles.secondaryText}>Memuat daftar tugas...</Text>
            </View>
          ) : (
            <View style={commonStyles.card} accessibilityLiveRegion="polite">
              <Text style={commonStyles.bodyText}>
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
