import React, { useState } from 'react';
import { View, Text, StyleSheet, KeyboardAvoidingView, Platform, ScrollView, Alert, ActivityIndicator } from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { colors } from '@/theme/colors';
import { spacing } from '@/theme/spacing';
import { typography } from '@/theme/typography';
import { useSaveEmployment } from '@/hooks/useUsers';

export default function EligibilityScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const productId = params.productId as string;

  const [income, setIncome] = useState('');
  const [employmentType, setEmploymentType] = useState('');

  const saveEmploymentMutation = useSaveEmployment();

  const isValid = income.length > 0 && employmentType.length > 0;

  const checkEligibility = async () => {
    if (!productId) {
      Alert.alert('Error', 'No loan product selected.');
      return;
    }

    try {
      // Intelligently saves (POSTs or PUTs) the employment record
      // This ensures we do not create duplicate records when revisiting this screen
      await saveEmploymentMutation.mutateAsync({
        employment_type: employmentType.toUpperCase(), // Match backend enum style
        monthly_income: parseFloat(income),
        is_current: true,
      });

      // Proceed to application DRAFT creation
      router.push(`/(app)/loans/application?productId=${productId}`);
    } catch (err: any) {
      Alert.alert('Error', err?.message || 'Failed to update financial profile.');
    }
  };

  return (
    <SafeAreaView style={styles.safe} edges={['bottom']}>
      <KeyboardAvoidingView 
        style={styles.keyboardView}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView style={styles.scroll} contentContainerStyle={styles.content}>
          <Text style={styles.title}>Check Eligibility</Text>
          <Text style={styles.subtitle}>
            Please provide some basic details to verify your eligibility for this loan.
          </Text>
          
          <View style={styles.form}>
            <Input
              label="Monthly Income (₹)"
              placeholder="e.g. 50000"
              keyboardType="number-pad"
              value={income}
              onChangeText={setIncome}
            />

            <Input
              label="Employment Type"
              placeholder="e.g. SALARIED or SELF_EMPLOYED"
              value={employmentType}
              onChangeText={setEmploymentType}
              autoCapitalize="characters"
            />
          </View>
        </ScrollView>

        <View style={styles.footer}>
          <Button
            title={saveEmploymentMutation.isPending ? "Saving..." : "Continue"}
            onPress={checkEligibility}
            disabled={!isValid || saveEmploymentMutation.isPending}
          />
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: colors.background,
  },
  keyboardView: {
    flex: 1,
  },
  scroll: {
    flex: 1,
  },
  content: {
    padding: spacing.lg,
  },
  title: {
    ...typography.h2,
    color: colors.textPrimary,
    marginBottom: spacing.xs,
  },
  subtitle: {
    ...typography.body,
    color: colors.textSecondary,
    marginBottom: spacing.xl,
  },
  form: {
    gap: spacing.lg,
  },
  footer: {
    padding: spacing.lg,
    paddingBottom: spacing.xl,
    backgroundColor: colors.surface,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
});
