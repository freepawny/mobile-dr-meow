/**
 * @file Daftar tugas operasional internal untuk SCR-05.
 * @layer App
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Alert, FlatList, Pressable, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router, type Href } from 'expo-router';
import { useAuth } from '@/contexts/AuthContext';
import { sendQueuedTaskUpdate, fetchBranchTasks } from '@/services/taskService';
import { useAppLifecycle } from '@/hooks/useAppLifecycle';
import { commonStyles } from '@/styles/commonStyles';
import { internalStyles } from '@/styles/internalStyles';
import type { InternalTaskDTO } from '@/types';

/**
 * Menampilkan daftar tugas cabang dengan status jaringan dan sinkronisasi antrean.
 * @returns Layar SCR-05.
 */
export default function InternalTasksScreen() {
  const { signOutLocal } = useAuth();
  const [tasks, setTasks] = useState<InternalTaskDTO[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isOffline, setIsOffline] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const isMountedRef = useRef(false);
  const wasSyncingRef = useRef(false);

  const revalidateSession = useCallback(async (): Promise<void> => {
    try {
      // TODO: Ganti dengan revalidasi profil remote dari AuthContext/authService saat tersedia.
    } catch {
      console.error('[SCR-05.revalidateSession]', 'Gagal memvalidasi sesi.');
    }
  }, []);

  const lifecycle = useAppLifecycle({
    sendQueuedUpdate: sendQueuedTaskUpdate,
    onRevalidate: revalidateSession,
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
          ['OFFLINE', 'TIMEOUT', 'HTTP_408'].includes(result.error.code) ||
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
      router.replace('/(internal)/login');
    } catch {
      console.error('[SCR-05.handleLogout]', 'Gagal keluar dari sesi lokal.');
      Alert.alert('Logout gagal', 'Sesi belum dapat dihapus. Silakan coba lagi.');
    } finally {
      if (isMountedRef.current) {
        setIsLoggingOut(false);
      }
    }
  }, [signOutLocal]);

  const handleCallCustomer = useCallback((_phone: string): void => {
    // TODO: Panggil telephonyService.callPhone saat service milik anggota lain tersedia.
    Alert.alert('Telepon customer', 'Integrasi telephonyService.callPhone belum tersedia.');
  }, []);

  const renderTask = useCallback(
    ({ item }: { item: InternalTaskDTO }) => (
      <View style={commonStyles.card}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Buka tugas booking ${item.bookingCode}, ${item.catName}`}
          accessibilityState={{ disabled: false, busy: false }}
          onPress={() =>
            router.push({
              pathname: '/(internal)/task/[id]',
              params: { id: item.id },
            } as Href)
          }>
          <Text style={commonStyles.sectionTitle}>{item.bookingCode}</Text>
          <Text style={commonStyles.bodyText}>Nama kucing: {item.catName}</Text>
          <Text style={commonStyles.secondaryText}>Pelanggan: {item.customerName} · {item.customerPhone}</Text>
          <Text style={commonStyles.secondaryText}>Jadwal: {item.bookingDate}, {item.timeSlot}</Text>
          <Text style={commonStyles.secondaryText}>
            Status grooming: {item.groomingStatus}
            {item.dispatchStatus ? ` · Pengiriman: ${item.dispatchStatus}` : ''}
          </Text>
        </Pressable>
        <Pressable
          style={[commonStyles.outlineButton, internalStyles.actionButton]}
          accessibilityRole="button"
          accessibilityLabel={`Telepon ${item.customerName}`}
          accessibilityState={{ disabled: false, busy: false }}
          onPress={() => handleCallCustomer(item.customerPhone)}>
          <Text style={commonStyles.outlineButtonText}>Telepon customer</Text>
        </Pressable>
      </View>
    ),
    [handleCallCustomer]
  );

  const listHeader = (
    <View style={commonStyles.scrollContent}>
      <Text style={commonStyles.title} accessibilityRole="header">Daftar Tugas Cabang</Text>

      {isOffline || queuedCount > 0 ? (
        <View style={commonStyles.card} accessibilityLiveRegion="polite">
          <Text style={commonStyles.bodyText} accessibilityRole="text">
            {isOffline ? 'Koneksi offline atau tidak tersedia.' : 'Ada pembaruan menunggu sinkronisasi.'}
          </Text>
          <Text style={commonStyles.secondaryText}>Antrean tertunda: {queuedCount} item</Text>
        </View>
      ) : null}

      {errorMessage ? (
        <View style={commonStyles.card} accessibilityLiveRegion="polite">
          <Text style={commonStyles.bodyText}>{errorMessage}</Text>
          <Pressable style={commonStyles.outlineButton} accessibilityRole="button"
            accessibilityLabel="Coba muat ulang daftar tugas"
            accessibilityState={{ disabled: isLoading, busy: isLoading }} disabled={isLoading}
            onPress={() => void loadTasks()}>
            <Text style={commonStyles.outlineButtonText}>Coba Lagi</Text>
          </Pressable>
        </View>
      ) : null}

      {syncError ? <Text style={commonStyles.secondaryText} accessibilityLiveRegion="polite">{syncError}</Text> : null}

      <View style={internalStyles.actionRow}>
        <Pressable style={[commonStyles.primaryButton, internalStyles.actionButton]}
          accessibilityRole="button" accessibilityLabel="Sinkronkan antrean tugas"
          accessibilityState={{ disabled: isSyncing, busy: isSyncing }} disabled={isSyncing}
          onPress={() => void handleSync()}>
          <Text style={commonStyles.primaryButtonText}>
            {isSyncing ? 'Menyinkronkan...' : 'Sinkronkan Antrean'}
          </Text>
        </Pressable>
      </View>

      <Pressable style={commonStyles.outlineButton} accessibilityRole="button"
        accessibilityLabel="Logout dari portal internal"
        accessibilityState={{ disabled: isLoggingOut, busy: isLoggingOut }} disabled={isLoggingOut}
        onPress={() => void handleLogout()}>
        <Text style={commonStyles.outlineButtonText}>{isLoggingOut ? 'Logout...' : 'Logout'}</Text>
      </Pressable>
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
        ListEmptyComponent={isLoading ? (
          <View style={commonStyles.card} accessibilityLabel="Memuat daftar tugas">
            <ActivityIndicator accessibilityLabel="Sedang memuat" />
            <Text style={commonStyles.secondaryText}>Memuat daftar tugas...</Text>
          </View>
        ) : <View style={commonStyles.card} accessibilityLiveRegion="polite">
          <Text style={commonStyles.bodyText}>
            {errorMessage ? 'Tugas belum dapat ditampilkan.' : 'Belum ada tugas untuk cabang ini.'}
          </Text>
        </View>}
      />
    </SafeAreaView>
  );
}
