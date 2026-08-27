import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { colors } from '@/theme/colors';
import { spacing } from '@/theme/spacing';
import { typography } from '@/theme/typography';

export default function WithdrawConfirmScreen() {
  const router = useRouter();
  
  // Fixtures for Phase 2 UI build
  const amount = 5000;
  const bankAccount = 'XXXX 4821';

  const handleConfirm = () => {
    // Navigate to payment processing flow
    router.replace('/(app)/payments');
  };

  return (
    <SafeAreaView style={styles.safe} edges={['bottom']}>
      <View style={styles.content}>
        <Text style={styles.title}>Confirm Withdrawal</Text>
        
        <Card style={styles.card}>
          <Text style={styles.label}>You are withdrawing</Text>
          <Text style={styles.amount}>₹{amount.toLocaleString()}</Text>
          
          <View style={styles.divider} />
          
          <View style={styles.row}>
            <Text style={styles.detailLabel}>To Bank Account</Text>
            <Text style={styles.detailValue}>{bankAccount}</Text>
          </View>
        </Card>
      </View>

      <View style={styles.footer}>
        <Button
          title="Cancel"
          variant="outline"
          onPress={() => router.back()}
          style={styles.button}
        />
        <View style={styles.gap} />
        <Button
          title="Confirm"
          onPress={handleConfirm}
          style={styles.button}
        />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    flex: 1,
    padding: spacing.lg,
  },
  title: {
    ...typography.h2,
    color: colors.textPrimary,
    marginBottom: spacing.xl,
  },
  card: {
    alignItems: 'center',
    padding: spacing.xl,
  },
  label: {
    ...typography.body,
    color: colors.textSecondary,
    marginBottom: spacing.xs,
  },
  amount: {
    ...typography.displayMedium,
    color: colors.textPrimary,
    marginBottom: spacing.lg,
  },
  divider: {
    width: '100%',
    height: 1,
    backgroundColor: colors.border,
    marginVertical: spacing.md,
  },
  row: {
    width: '100%',
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: spacing.sm,
  },
  detailLabel: {
    ...typography.body,
    color: colors.textSecondary,
  },
  detailValue: {
    ...typography.bodyLarge,
    color: colors.textPrimary,
    fontWeight: '500',
  },
  footer: {
    flexDirection: 'row',
    padding: spacing.lg,
    paddingBottom: spacing.xl,
    backgroundColor: colors.surface,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  button: {
    flex: 1,
  },
  gap: {
    width: spacing.md,
  },
});
