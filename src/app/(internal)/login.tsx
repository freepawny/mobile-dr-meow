/**
 * @file Layar SCR-04 (Login Portal Internal) berbasis JWT & SecureStore tanpa bypass RBAC.
 * @layer App
 */

import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  Switch,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AppButton } from '@/components/common/AppButton';
import { AppTextInput } from '@/components/common/AppTextInput';
import { SegmentedControl } from '@/components/common/SegmentedControl';
import { BRANCHES } from '@/constants/businessRules';
import { BRANCH_OPTIONS } from '@/constants/customerOptions';
import { COLORS } from '@/constants/theme';
import { useAuth } from '@/contexts/AuthContext';
import { useBranch } from '@/contexts/BranchContext';
import { commonStyles } from '@/styles/commonStyles';
import { internalStyles } from '@/styles/internalStyles';
import type { BranchId } from '@/types';

/**
 * Layar login portal internal DR. MEOWW dengan pemilih cabang, Ingat Sesi Saya, dan aksesibilitas penuh.
 * @returns Tampilan layar SCR-04 terhubung ke AuthContext dan BranchContext.
 */
export default function InternalLoginScreen() {
  const { session, signIn, signOut, authError, clearAuthError } = useAuth();
  const { activeBranchId, setActiveBranchId } = useBranch();
  const [selectedBranch, setSelectedBranch] = useState<BranchId>(activeBranchId);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [keepLoggedIn, setKeepLoggedIn] = useState(true);
  const [emailError, setEmailError] = useState<string | null>(null);
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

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
      : !trimmedEmail.includes('@')
        ? 'Format email tidak valid.'
        : null;
    const nextPasswordError = !password ? 'Kata sandi wajib diisi.' : null;
    setEmailError(nextEmailError);
    setPasswordError(nextPasswordError);
    if (nextEmailError || nextPasswordError) {
      return;
    }

    setIsSubmitting(true);
    try {
      const result = await signIn({
        email: trimmedEmail,
        password,
        selectedBranchId: selectedBranch,
        keepLoggedIn,
      });
      if (!result.ok) {
        setSubmitError(result.error.message);
        return;
      }
      setActiveBranchId(result.data.branchId);
      router.replace('/(internal)');
    } catch (error: unknown) {
      console.warn(
        '[InternalLoginScreen.handleLogin]',
        error instanceof Error ? error.message : 'Login gagal tak terduga.'
      );
      setSubmitError('Tidak dapat terhubung ke server autentikasi. Periksa koneksi internet Anda.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleBackToCustomer = () => {
    if (router.canGoBack()) {
      router.back();
      return;
    }
    router.replace('/(customer)');
  };

  if (session) {
    return (
      <SafeAreaView style={commonStyles.screen} edges={['top', 'bottom']}>
        <ScrollView contentContainerStyle={commonStyles.scrollContentNoDock}>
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
          </View>
          <AppButton
            label="Buka Daftar Tugas Cabang"
            variant="dark"
            onPress={() => router.replace('/(internal)')}
          />
          <AppButton label="Keluar (Logout Bersih)" variant="danger" onPress={() => void signOut()} />
          <AppButton label="Kembali ke Beranda Pelanggan" variant="outline" onPress={handleBackToCustomer} />
        </ScrollView>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={commonStyles.screen} edges={['top', 'bottom']}>
      <KeyboardAvoidingView
        style={commonStyles.flexContainer}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={commonStyles.topbar}>
          <Pressable
            onPress={handleBackToCustomer}
            disabled={isSubmitting}
            accessibilityRole="button"
            accessibilityLabel="Kembali ke beranda pelanggan"
            style={commonStyles.circleIconBtn}>
            <Ionicons name="chevron-back" size={20} color={COLORS.textPrimary} />
          </Pressable>
          <View style={commonStyles.topbarTitleGroup}>
            <Text style={[commonStyles.topbarTitle, { fontSize: 19 }]} accessibilityRole="header">
              Portal Internal
            </Text>
            <Text style={commonStyles.topbarSubtitle}>Akses Driver &amp; Staf Klinik</Text>
          </View>
        </View>

        <ScrollView
          contentContainerStyle={commonStyles.scrollContentNoDock}
          keyboardShouldPersistTaps="handled">
          {visibleError ? (
            <View
              accessible
              style={internalStyles.dangerBox}
              accessibilityRole="alert"
              accessibilityLiveRegion="polite">
              <Text style={internalStyles.dangerBoxText} allowFontScaling>
                Gagal Masuk: {visibleError}
              </Text>
            </View>
          ) : null}

          <View style={commonStyles.card}>
            <Text style={commonStyles.sectionEyebrow} allowFontScaling>
              Pilih Cabang Operasional
            </Text>
            <SegmentedControl
              options={BRANCH_OPTIONS}
              selected={selectedBranch}
              onSelect={handleSelectBranch}
              disabled={isSubmitting}
              accessibilityLabel="Pilih cabang operasional"
            />

            <AppTextInput
              label="Email Akun Internal"
              value={email}
              onChangeText={(text) => {
                setEmail(text);
                if (emailError) {
                  setEmailError(null);
                }
              }}
              placeholder="nama@drmeoww.id"
              required
              editable={!isSubmitting}
              keyboardType="email-address"
              autoCapitalize="none"
              autoComplete="email"
              errorMessage={emailError}
            />
            <AppTextInput
              label="Kata Sandi"
              value={password}
              onChangeText={(text) => {
                setPassword(text);
                if (passwordError) {
                  setPasswordError(null);
                }
              }}
              placeholder="Masukkan kata sandi"
              required
              editable={!isSubmitting}
              secureTextEntry
              autoCapitalize="none"
              autoComplete="password"
              errorMessage={passwordError}
            />

            <View style={internalStyles.switchRow}>
              <View style={{ flex: 1 }}>
                <Text style={commonStyles.bodyText} allowFontScaling>
                  Ingat Sesi Saya
                </Text>
                <Text style={commonStyles.helperText}>Tersimpan aman via SecureStore</Text>
              </View>
              <Switch
                value={keepLoggedIn}
                disabled={isSubmitting}
                onValueChange={setKeepLoggedIn}
                trackColor={{ false: COLORS.borderStrong, true: COLORS.primary }}
                accessibilityRole="switch"
                accessibilityLabel="Ingat sesi saya di perangkat ini"
                accessibilityState={{ checked: keepLoggedIn, disabled: isSubmitting }}
              />
            </View>

            <AppButton
              label="Masuk ke Portal Internal"
              variant="dark"
              loading={isSubmitting}
              disabled={isSubmitting}
              accessibilityHint="Mengautentikasi akun dan membuka daftar tugas cabang"
              onPress={() => void handleLogin()}
            />
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
