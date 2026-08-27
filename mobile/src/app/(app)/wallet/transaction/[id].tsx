import React from 'react';
import { View, Text, StyleSheet, ScrollView } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { Card } from '@/components/ui/Card';
import { colors } from '@/theme/colors';
import { spacing } from '@/theme/spacing';
import { typography } from '@/theme/typography';

const TRANSACTION_FIXTURE = {
  id: 'tx_1',
  type: 'EMI Paid',
  amount: -6600,
  date: '25 Aug 2026, 10:30 AM',
  status: 'Completed',
  referenceNo: 'REF987654321',
  description: 'Monthly EMI payment for Loan L-4512',
};

export default function TransactionDetailsScreen() {
  const { id } = useLocalSearchParams();
  
  const isPositive = TRANSACTION_FIXTURE.amount > 0;

  return (
    <SafeAreaView style={styles.safe} edges={['bottom']}>
      <ScrollView style={styles.scroll} contentContainerStyle={styles.content}>
        
        <View style={styles.header}>
          <View style={[
            styles.iconCircle,
            { backgroundColor: isPositive ? 'rgba(34, 197, 94, 0.1)' : 'rgba(239, 68, 68, 0.1)' }
          ]}>
            <Ionicons 
              name={isPositive ? 'arrow-down' : 'arrow-up'} 
              size={32} 
              color={isPositive ? colors.success : colors.error} 
            />
          </View>
          <Text style={[
            styles.amount,
            { color: isPositive ? colors.success : colors.textPrimary }
          ]}>
            {isPositive ? '+' : ''}₹{Math.abs(TRANSACTION_FIXTURE.amount).toLocaleString()}
          </Text>
          <Text style={styles.type}>{TRANSACTION_FIXTURE.type}</Text>
          <Text style={styles.date}>{TRANSACTION_FIXTURE.date}</Text>
        </View>

        <Card style={styles.detailsCard}>
          <View style={styles.row}>
            <Text style={styles.label}>Status</Text>
            <View style={styles.statusBadge}>
              <Text style={styles.statusText}>{TRANSACTION_FIXTURE.status}</Text>
            </View>
          </View>
          <View style={styles.divider} />
          <View style={styles.row}>
            <Text style={styles.label}>Reference Number</Text>
            <Text style={styles.value}>{TRANSACTION_FIXTURE.referenceNo}</Text>
          </View>
          <View style={styles.divider} />
          <View style={styles.row}>
            <Text style={styles.label}>Description</Text>
            <Text style={styles.value}>{TRANSACTION_FIXTURE.description}</Text>
          </View>
        </Card>

      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: colors.background,
  },
  scroll: {
    flex: 1,
  },
  content: {
    padding: spacing.lg,
  },
  header: {
    alignItems: 'center',
    marginBottom: spacing['2xl'],
    marginTop: spacing.xl,
  },
  iconCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.lg,
  },
  amount: {
    ...typography.displayMedium,
    marginBottom: spacing.sm,
  },
  type: {
    ...typography.h3,
    color: colors.textPrimary,
    marginBottom: spacing.xs,
  },
  date: {
    ...typography.body,
    color: colors.textSecondary,
  },
  detailsCard: {
    padding: spacing.lg,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: spacing.sm,
  },
  label: {
    ...typography.body,
    color: colors.textSecondary,
  },
  value: {
    ...typography.bodyLarge,
    color: colors.textPrimary,
    fontWeight: '500',
    flexShrink: 1,
    textAlign: 'right',
  },
  divider: {
    height: 1,
    backgroundColor: colors.border,
    marginVertical: spacing.sm,
  },
  statusBadge: {
    backgroundColor: 'rgba(34, 197, 94, 0.1)',
    paddingHorizontal: spacing.md,
    paddingVertical: 4,
    borderRadius: spacing.sm,
  },
  statusText: {
    ...typography.labelSmall,
    color: colors.success,
  },
});
