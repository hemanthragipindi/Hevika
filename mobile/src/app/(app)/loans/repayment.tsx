import React from 'react';
import { View, Text, StyleSheet, ScrollView } from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { colors } from '@/theme/colors';
import { spacing } from '@/theme/spacing';
import { typography } from '@/theme/typography';

const REPAYMENT_FIXTURE = {
  loanId: 'L-4512',
  emi: 8791,
  dueDate: '05 Sep 2026',
  outstanding: 75000,
  schedule: [
    { id: '1', date: '05 Sep 2026', amount: 8791, status: 'Upcoming' },
    { id: '2', date: '05 Aug 2026', amount: 8791, status: 'Paid' },
    { id: '3', date: '05 Jul 2026', amount: 8791, status: 'Paid' },
  ]
};

export default function RepaymentScreen() {
  const router = useRouter();

  return (
    <SafeAreaView style={styles.safe} edges={['bottom']}>
      <ScrollView style={styles.scroll} contentContainerStyle={styles.content}>
        
        <Card style={styles.summaryCard}>
          <Text style={styles.summaryTitle}>Next EMI Due</Text>
          <Text style={styles.emiAmount}>₹{REPAYMENT_FIXTURE.emi.toLocaleString()}</Text>
          <Text style={styles.dueDate}>Due on {REPAYMENT_FIXTURE.dueDate}</Text>
          
          <Button
            title="Pay Now"
            onPress={() => router.push('/(app)/payments')}
            style={styles.payButton}
          />
        </Card>

        <Text style={styles.sectionTitle}>Repayment Schedule</Text>
        <Card style={styles.scheduleCard}>
          {REPAYMENT_FIXTURE.schedule.map((item, index) => (
            <View key={item.id}>
              <View style={styles.scheduleRow}>
                <View>
                  <Text style={styles.scheduleDate}>{item.date}</Text>
                  <Text style={styles.scheduleAmount}>₹{item.amount.toLocaleString()}</Text>
                </View>
                <View style={[
                  styles.statusBadge,
                  item.status === 'Paid' ? styles.statusPaid : styles.statusUpcoming
                ]}>
                  <Text style={[
                    styles.statusText,
                    item.status === 'Paid' ? styles.textPaid : styles.textUpcoming
                  ]}>
                    {item.status}
                  </Text>
                </View>
              </View>
              {index < REPAYMENT_FIXTURE.schedule.length - 1 && (
                <View style={styles.divider} />
              )}
            </View>
          ))}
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
    paddingBottom: spacing['4xl'],
  },
  summaryCard: {
    alignItems: 'center',
    padding: spacing.xl,
    marginBottom: spacing.xl,
  },
  summaryTitle: {
    ...typography.bodyLarge,
    color: colors.textSecondary,
    marginBottom: spacing.sm,
  },
  emiAmount: {
    ...typography.displayMedium,
    color: colors.textPrimary,
    marginBottom: spacing.xs,
  },
  dueDate: {
    ...typography.body,
    color: colors.textSecondary,
    marginBottom: spacing.xl,
  },
  payButton: {
    width: '100%',
  },
  sectionTitle: {
    ...typography.h3,
    color: colors.textPrimary,
    marginBottom: spacing.md,
  },
  scheduleCard: {
    padding: 0,
  },
  scheduleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: spacing.lg,
  },
  scheduleDate: {
    ...typography.body,
    color: colors.textSecondary,
    marginBottom: 4,
  },
  scheduleAmount: {
    ...typography.h3,
    color: colors.textPrimary,
  },
  statusBadge: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
    borderRadius: spacing.sm,
  },
  statusPaid: {
    backgroundColor: 'rgba(34, 197, 94, 0.1)',
  },
  textPaid: {
    ...typography.labelSmall,
    color: colors.success,
  },
  statusUpcoming: {
    backgroundColor: 'rgba(234, 179, 8, 0.1)',
  },
  textUpcoming: {
    ...typography.labelSmall,
    color: colors.warning,
  },
  divider: {
    height: 1,
    backgroundColor: colors.border,
    marginLeft: spacing.lg,
  },
});
