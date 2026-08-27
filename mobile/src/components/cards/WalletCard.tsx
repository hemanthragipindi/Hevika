import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { colors } from '../../theme/colors';
import { spacing } from '../../theme/spacing';
import { typography } from '../../theme/typography';
import { Card } from '../ui/Card';

interface WalletCardProps {
  balance: number;
  currency: string;
  status: string;
}

export function WalletCard({ balance, currency, status }: WalletCardProps) {
  const formattedBalance = new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: currency || 'INR',
    minimumFractionDigits: 2,
  }).format(balance);

  return (
    <Card style={styles.card}>
      <Text style={styles.label}>Available Balance</Text>
      <Text style={styles.balance}>{formattedBalance}</Text>
      <View style={styles.statusRow}>
        <View
          style={[
            styles.statusDot,
            { backgroundColor: status === 'ACTIVE' ? colors.success : colors.warning },
          ]}
        />
        <Text style={styles.statusText}>{status}</Text>
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.primary,
    borderColor: 'transparent',
  },
  label: {
    ...typography.label,
    color: 'rgba(255, 255, 255, 0.8)',
    marginBottom: spacing.xs,
  },
  balance: {
    ...typography.displayLarge,
    color: colors.textPrimary,
    marginBottom: spacing.md,
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: spacing.sm,
  },
  statusText: {
    ...typography.bodySmall,
    color: 'rgba(255, 255, 255, 0.7)',
    textTransform: 'capitalize',
  },
});
