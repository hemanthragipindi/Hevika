import React, { useState } from 'react';
import { View, Text, StyleSheet, KeyboardAvoidingView, Platform, ScrollView } from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { colors } from '@/theme/colors';
import { spacing } from '@/theme/spacing';
import { typography } from '@/theme/typography';

const AVAILABLE_BALANCE = 25000;

export default function WithdrawScreen() {
  const router = useRouter();
  const [amount, setAmount] = useState('');

  const isAmountValid = amount && Number(amount) > 0 && Number(amount) <= AVAILABLE_BALANCE;

  return (
    <SafeAreaView style={styles.safe} edges={['bottom']}>
      <KeyboardAvoidingView 
        style={styles.keyboardView}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView style={styles.scroll} contentContainerStyle={styles.content}>
          <Text style={styles.title}>Withdraw Money</Text>
          
          <View style={styles.balanceContainer}>
            <Text style={styles.balanceLabel}>Available Balance</Text>
            <Text style={styles.balanceValue}>₹{AVAILABLE_BALANCE.toLocaleString()}</Text>
          </View>

          <Input
            label="Amount (₹)"
            placeholder="0"
            keyboardType="number-pad"
            value={amount}
            onChangeText={setAmount}
            style={styles.input}
          />
          
          {amount && Number(amount) > AVAILABLE_BALANCE && (
            <Text style={styles.errorText}>Amount exceeds available balance</Text>
          )}

          <Button
            title="Withdraw Max"
            variant="text"
            onPress={() => setAmount(AVAILABLE_BALANCE.toString())}
            style={styles.maxButton}
          />
        </ScrollView>

        <View style={styles.footer}>
          <Button
            title="Continue"
            onPress={() => router.push('/(app)/wallet/withdraw-confirm')}
            disabled={!isAmountValid}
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
    marginBottom: spacing.md,
  },
  balanceContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    backgroundColor: colors.surfaceElevated,
    padding: spacing.md,
    borderRadius: spacing.sm,
    marginBottom: spacing.xl,
  },
  balanceLabel: {
    ...typography.body,
    color: colors.textSecondary,
  },
  balanceValue: {
    ...typography.bodyLarge,
    color: colors.textPrimary,
    fontWeight: '600',
  },
  input: {
    marginBottom: spacing.xs,
  },
  errorText: {
    ...typography.labelSmall,
    color: colors.error,
    marginBottom: spacing.md,
  },
  maxButton: {
    alignSelf: 'flex-start',
    paddingHorizontal: 0,
    marginTop: spacing.md,
  },
  footer: {
    padding: spacing.lg,
    paddingBottom: spacing.xl,
    backgroundColor: colors.surface,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
});
