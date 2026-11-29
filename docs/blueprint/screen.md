# Blueprint: Screen (`src/app/`)

> **Aturan Kunci:** Komposisi layar & navigasi saja (~≤200 baris). Dilarang memanggil `fetch`, `AsyncStorage`, `SecureStore`, atau SDK hardware langsung; konsumsi lewat `src/hooks/` & `src/contexts/`.

```tsx
/**
 * @file Layar daftar dan aksi utama untuk entitas fitur.
 * @layer App
 */

import { router } from 'expo-router';
import { ActivityIndicator, Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { EntityCard } from '@/components/feature/EntityCard';
import { COLORS } from '@/constants/theme';
import { useEntityList } from '@/hooks/useEntityList';
import { commonStyles } from '@/styles/commonStyles';

/**
 * Layar utama untuk menampilkan daftar entitas dan navigasi ke detail.
 * @returns Elemen JSX layar Expo Router yang aksesibel.
 */
export default function FeatureListScreen() {
  const { items, isLoading, errorMessage, refresh } = useEntityList();

  if (isLoading) {
    return (
      <SafeAreaView style={commonStyles.screen} edges={['bottom']}>
        <View style={commonStyles.centered} accessibilityLabel="Memuat data">
          <ActivityIndicator size="large" color={COLORS.primary} />
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={commonStyles.screen} edges={['bottom']}>
      <ScrollView contentContainerStyle={commonStyles.scrollContent}>
        <Text style={commonStyles.title} accessibilityRole="header">
          Daftar Entitas
        </Text>

        {errorMessage ? (
          <View style={commonStyles.card} accessibilityLiveRegion="polite">
            <Text style={commonStyles.errorText}>{errorMessage}</Text>
            <Pressable
              style={commonStyles.outlineButton}
              accessibilityRole="button"
              accessibilityLabel="Muat ulang data"
              onPress={refresh}>
              <Text style={commonStyles.outlineButtonText}>Coba Lagi</Text>
            </Pressable>
          </View>
        ) : null}

        {items.map((item) => (
          <EntityCard
            key={item.id}
            item={item}
            onPress={() => router.push(`/feature/${item.id}`)}
          />
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}
```
