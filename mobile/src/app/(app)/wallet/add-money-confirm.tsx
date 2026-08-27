import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { colors } from '@/theme/colors';
import { spacing } from '@/theme/spacing';
import { typography } from '@/theme/typography';

export default function AddMoneyConfirmScreen() {
  const router = useRouter();
  
  // Using a fixture for amount since it's Phase 2 UI build
  const amount = 10000; 

  const handleConfirm = () => {
    // In Phase 2: simply navigate to the payment processing flow
    router.replace('/(app)/payments');
  };

  return (
    <SafeAreaView style={styles.safe} edges={['bottom']}>
      <View style={styles.content}>
        <Text style={styles.title}>Confirm Deposit</Text>
        
        <Card style={styles.card}>
          <Text style={styles.label}>You are adding</Text>
          <Text style={styles.amount}>₹{amount.toLocaleString()}</Text>
          
          <View style={styles.divider} />
          
          <View style={styles.row}>
            <Text style={styles.detailLabel}>To</Text>
            <Text style={styles.detailValue}>Hevika Wallet</Text>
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
