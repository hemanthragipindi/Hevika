import React, { useState } from 'react';
import { View, Text, StyleSheet, KeyboardAvoidingView, Platform, ScrollView, Alert } from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { colors } from '@/theme/colors';
import { spacing } from '@/theme/spacing';
import { typography } from '@/theme/typography';
import { useCreateApplication } from '@/hooks/useLoans';
import { useBorrowerJourney } from '@/hooks/useBorrowerJourney';

export default function ApplicationScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const productId = params.productId as string;
  const { journeyData } = useBorrowerJourney();
  const availableCredit = journeyData.credit?.available_credit || 0;

  const [loanAmount, setLoanAmount] = useState('');
  const [tenure, setTenure] = useState('');
  const [purpose, setPurpose] = useState('');

  const createApplicationMutation = useCreateApplication();

  const isValid = loanAmount.length > 0 && tenure.length > 0 && purpose.length > 0;

  const handleCreateDraft = async () => {
    if (!productId) {
      Alert.alert('Error', 'Missing loan product ID.');
      return;
    }

    const requestedAmount = parseFloat(loanAmount);
    if (requestedAmount > availableCredit) {
      Alert.alert('Limit Exceeded', `You can only apply up to your available credit limit of ₹${availableCredit.toLocaleString()}.`);
      return;
    }

    try {
      const draft = await createApplicationMutation.mutateAsync({
        loan_product_id: productId,
        requested_amount: requestedAmount,
        requested_tenure: parseInt(tenure, 10),
        purpose: purpose,
      });

      // Proceed to review and submit screen
      router.push(`/(app)/loans/application-details?applicationId=${draft.id}`);
    } catch (err: any) {
      Alert.alert('Error', err?.message || 'Failed to create loan application draft.');
    }
  };

  return (
    <SafeAreaView style={styles.safe} edges={['bottom']}>
      <KeyboardAvoidingView 
        style={styles.keyboardView}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView style={styles.scroll} contentContainerStyle={styles.content}>
          <Text style={styles.title}>Loan Application</Text>
          <Text style={styles.subtitle}>
            Please specify your loan requirements to find the best lender matches.
          </Text>
          
          <View style={styles.form}>
            <Input
              label="Desired Loan Amount (₹)"
              placeholder="e.g. 100000"
              keyboardType="number-pad"
              value={loanAmount}
              onChangeText={setLoanAmount}
            />

            <Input
              label="Tenure (Months)"
              placeholder="e.g. 12"
              keyboardType="number-pad"
              value={tenure}
              onChangeText={setTenure}
            />

            <Input
              label="Purpose of Loan"
              placeholder="e.g. Home Renovation"
              value={purpose}
              onChangeText={setPurpose}
            />
          </View>
        </ScrollView>

        <View style={styles.footer}>
          <Button
            title={createApplicationMutation.isPending ? "Creating Draft..." : "Review Application"}
            onPress={handleCreateDraft}
            disabled={!isValid || createApplicationMutation.isPending}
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
