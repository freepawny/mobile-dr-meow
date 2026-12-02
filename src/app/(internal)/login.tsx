/**
 * @file Layar SCR-04 (Login Portal Internal) untuk Driver dan Staf Klinik berbasis JWT & SecureStore.
 * @layer App
 */

import { router, type Href } from 'expo-router';
import { useState } from 'react';
import {
  KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Switch, Text, View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AppButton } from '@/components/common/AppButton';
import { AppTextInput } from '@/components/common/AppTextInput';
import { BRANCHES } from '@/constants/businessRules';
import { COLORS, RADIUS, SPACING, TOUCH_TARGET, TYPOGRAPHY } from '@/constants/theme';
import { useAuth } from '@/contexts/AuthContext';
import { useBranch } from '@/contexts/BranchContext';
import { commonStyles } from '@/styles/commonStyles';
import type { BranchId } from '@/types';

const BRANCH_IDS: readonly BranchId[] = ['sukun', 'pakis'];

/**
 * Layar login portal internal DR. MEOWW dengan pemilih cabang, opsi Ingat Sesi Saya, dan aksesibilitas penuh.
 * @returns Tampilan layar SCR-04 yang terhubung ke AuthContext dan BranchContext.
 */
export default function InternalLoginScreen() {
  const { session, signIn, signOut, authError, clearAuthError } = useAuth();
  const { activeBranchId, setActiveBranchId } = useBranch();
  const [selectedBranch, setSelectedBranch] = useState<BranchId>(activeBranchId);
  const [email, setEmail] = useState<string>('');
  const [password, setPassword] = useState<string>('');
  const [keepLoggedIn, setKeepLoggedIn] = useState<boolean>(true);
  const [emailError, setEmailError] = useState<string | null>(null);
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

  const visibleError = submitError ?? authError;

  const handleSelectBranch = (branchId: BranchId) => {
    setSelectedBranch(branchId);
    setActiveBranchId(branchId);
    setSubmitError(null);
    clearAuthError();
  };

  const handleLogin = async () => {
    clearAuthError();
    setSubmitError(null);
    const trimmedEmail = email.trim();
    const nextEmailError = !trimmedEmail
      ? 'Email akun internal wajib diisi.'
      : !trimmedEmail.includes('@') ? 'Format email tidak valid.' : null;
    const nextPasswordError = !password ? 'Kata sandi wajib diisi.' : null;
    setEmailError(nextEmailError);
    setPasswordError(nextPasswordError);
    if (nextEmailError || nextPasswordError) return;

    setIsSubmitting(true);
    const result = await signIn({ email: trimmedEmail, password, selectedBranchId: selectedBranch, keepLoggedIn });
    setIsSubmitting(false);
    if (!result.ok) { setSubmitError(result.error.message); return; }
    setActiveBranchId(result.data.branchId);
    router.replace('/(internal)' as Href);
  };

  const handleBackToCustomer = () => {
    if (router.canGoBack()) { router.back(); return; }
    router.replace('/(customer)');
  };

  if (session) {
    return (
      <SafeAreaView style={commonStyles.screen} edges={['bottom']}>
        <ScrollView contentContainerStyle={commonStyles.scrollContent}>
          <View style={commonStyles.card} accessibilityLiveRegion="polite">
            <Text style={commonStyles.title} accessibilityRole="header" allowFontScaling>
              Sesi Internal Aktif
            </Text>
            <Text style={commonStyles.bodyText} allowFontScaling>
              Peran: {session.role === 'driver' ? 'Driver' : 'Staf Klinik'}
            </Text>
            <Text style={commonStyles.bodyText} allowFontScaling>
              Cabang: {BRANCHES[session.branchId].name}
            </Text>
            <Text style={commonStyles.secondaryText} allowFontScaling>
              Token JWT tersimpan aman di SecureStore. Rute daftar tugas (SCR-05) akan aktif setelah integrasi modul Farel.
            </Text>
          </View>
          <AppButton label="Keluar (Logout Bersih)" variant="danger" onPress={() => void signOut()} />
          <AppButton label="Kembali ke Beranda Pelanggan" variant="outline" onPress={handleBackToCustomer} />
        </ScrollView>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={commonStyles.screen} edges={['bottom']}>
      <KeyboardAvoidingView style={styles.flexContainer} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={commonStyles.scrollContent} keyboardShouldPersistTaps="handled">
          <View style={commonStyles.card}>
            <Text style={commonStyles.title} accessibilityRole="header" allowFontScaling>
              Login Portal Internal
            </Text>
            <Text style={commonStyles.secondaryText} allowFontScaling>
              Masuk sebagai Driver atau Staf Klinik sesuai cabang operasional terdaftar.
            </Text>
          </View>

          {visibleError ? (
            <View style={styles.alertBox} accessibilityRole="alert" accessibilityLiveRegion="polite">
              <Text style={styles.alertText} allowFontScaling>Gagal Masuk: {visibleError}</Text>
            </View>
          ) : null}

          <View style={commonStyles.card}>
            <Text style={commonStyles.sectionTitle} accessibilityRole="header" allowFontScaling>
              Pilih Cabang Operasional
            </Text>
            <View style={styles.branchRow} accessibilityRole="radiogroup">
              {BRANCH_IDS.map((branchId) => {
                const isSelected = selectedBranch === branchId;
                return (
                  <Pressable
                    key={branchId}
                    style={[styles.branchOption, isSelected ? styles.branchOptionActive : null]}
                    disabled={isSubmitting}
                    accessibilityRole="radio"
                    accessibilityLabel={`Pilih ${BRANCHES[branchId].name}`}
                    accessibilityState={{ selected: isSelected, disabled: isSubmitting }}
                    onPress={() => handleSelectBranch(branchId)}>
                    <Text style={isSelected ? styles.branchTextActive : commonStyles.bodyText} allowFontScaling>
                      {isSelected ? `[Dipilih] ${BRANCHES[branchId].name}` : BRANCHES[branchId].name}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            <AppTextInput
              label="Email Akun Internal" value={email}
              onChangeText={(t) => { setEmail(t); if (emailError) setEmailError(null); }}
              placeholder="nama@drmeoww.id" required editable={!isSubmitting}
              keyboardType="email-address" autoCapitalize="none" autoComplete="email" errorMessage={emailError}
            />
            <AppTextInput
              label="Kata Sandi" value={password}
              onChangeText={(t) => { setPassword(t); if (passwordError) setPasswordError(null); }}
              placeholder="Masukkan kata sandi" required editable={!isSubmitting}
              secureTextEntry autoCapitalize="none" autoComplete="password" errorMessage={passwordError}
            />

            <View style={styles.switchRow}>
              <Text style={commonStyles.bodyText} allowFontScaling>Ingat Sesi Saya</Text>
              <Switch
                value={keepLoggedIn} disabled={isSubmitting} onValueChange={setKeepLoggedIn}
                accessibilityRole="switch" accessibilityLabel="Ingat sesi saya di perangkat ini"
                accessibilityState={{ checked: keepLoggedIn, disabled: isSubmitting }}
              />
            </View>

            <AppButton
              label="Masuk ke Portal Internal" loading={isSubmitting} disabled={isSubmitting}
              accessibilityHint="Mengautentikasi akun dan membuka daftar tugas cabang" onPress={handleLogin}
            />
          </View>

          <AppButton label="Kembali ke Beranda Pelanggan" variant="outline" disabled={isSubmitting} onPress={handleBackToCustomer} />
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  flexContainer: { flex: 1 },
  branchRow: { gap: SPACING.sm },
  branchOption: { minHeight: TOUCH_TARGET.MIN_SIZE, borderWidth: 1, borderColor: COLORS.border, borderRadius: RADIUS.md, paddingHorizontal: SPACING.md, paddingVertical: SPACING.sm, justifyContent: 'center', backgroundColor: COLORS.surface },
  branchOptionActive: { borderColor: COLORS.primary, borderWidth: 2, backgroundColor: COLORS.primarySurface },
  branchTextActive: { fontSize: TYPOGRAPHY.base, fontWeight: '600', color: COLORS.primary },
  switchRow: { minHeight: TOUCH_TARGET.MIN_SIZE, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: SPACING.sm },
  alertBox: { backgroundColor: COLORS.status.dangerSurface, borderWidth: 1, borderColor: COLORS.status.dangerText, borderRadius: RADIUS.md, padding: SPACING.md },
  alertText: { fontSize: TYPOGRAPHY.sm, fontWeight: '600', color: COLORS.status.dangerText },
});
