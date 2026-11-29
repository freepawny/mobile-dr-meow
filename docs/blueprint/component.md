# Blueprint: Component (`src/components/`)

> **Aturan Kunci:** Komponen presentasional murni atau modal UI. Wajib props interface eksplisit, touch target `>= 44 x 44 dp`, properti aksesibilitas native RN, dan nol I/O langsung.

```tsx
/**
 * @file Komponen kartu presentasional yang dapat digunakan ulang untuk menampilkan ringkasan entitas.
 * @layer Components
 */

import { Pressable, Text, View } from 'react-native';
import { commonStyles } from '@/styles/commonStyles';
import type { EntitySummaryDTO } from '@/types';

/** Properti input untuk komponen EntityCard. */
export interface EntityCardProps {
  item: EntitySummaryDTO;
  disabled?: boolean;
  onPress: () => void;
}

/**
 * Menampilkan ringkasan satu entitas dalam kartu yang dapat disentuh.
 * @param props Properti kartu meliputi data entitas, status nonaktif, dan handler klik.
 * @returns Elemen Pressable yang memenuhi standar target sentuh dan pembaca layar.
 */
export function EntityCard({ item, disabled = false, onPress }: EntityCardProps) {
  return (
    <Pressable
      style={commonStyles.card}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={`Buka detail ${item.title}`}
      accessibilityState={{ disabled }}
      onPress={onPress}>
      <View>
        <Text style={commonStyles.sectionTitle}>{item.title}</Text>
        <Text style={commonStyles.secondaryText}>Status: {item.status}</Text>
      </View>
    </Pressable>
  );
}
```
