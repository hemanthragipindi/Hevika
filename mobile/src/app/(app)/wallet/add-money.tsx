import React, { useState } from 'react';
import { View, Text, StyleSheet, KeyboardAvoidingView, Platform, ScrollView } from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { colors } from '@/theme/colors';
import { spacing } from '@/theme/spacing';
import { typography } from '@/theme/typography';

const QUICK_AMOUNTS = [1000, 5000, 10000];

export default function AddMoneyScreen() {
  const router = useRouter();
  const [amount, setAmount] = useState('');

  return (
    <SafeAreaView style={styles.safe} edges={['bottom']}>
      <KeyboardAvoidingView 
        style={styles.keyboardView}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView style={styles.scroll} contentContainerStyle={styles.content}>
          <Text style={styles.title}>Add Money to Wallet</Text>
          
          <Input
            label="Amount (₹)"
            placeholder="0"
            keyboardType="number-pad"
            value={amount}
            onChangeText={setAmount}
            style={styles.input}
          />

          <View style={styles.quickAmounts}>
            {QUICK_AMOUNTS.map((amt) => (
              <Button
                key={amt}
                title={`+₹${amt}`}
                variant="outline"
                onPress={() => setAmount(amt.toString())}
                style={styles.quickButton}
              />
            ))}
          </View>
        </ScrollView>

        <View style={styles.footer}>
          <Button
            title="Continue"
            onPress={() => router.push('/(app)/wallet/add-money-confirm')}
            disabled={!amount || Number(amount) <= 0}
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
    marginBottom: spacing.xl,
  },
  input: {
    marginBottom: spacing.lg,
  },
  quickAmounts: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  quickButton: {
    flex: 1,
    paddingVertical: spacing.sm,
  },
  footer: {
    padding: spacing.lg,
    paddingBottom: spacing.xl,
    backgroundColor: colors.surface,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
});
