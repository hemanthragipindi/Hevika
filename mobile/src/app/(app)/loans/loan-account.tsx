import React from 'react';
import { View, Text, StyleSheet, ScrollView, ActivityIndicator } from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { colors } from '@/theme/colors';
import { spacing } from '@/theme/spacing';
import { typography } from '@/theme/typography';
import { useMyLoanAccounts, useRepaymentSchedule } from '@/hooks/useServicing';

export default function LoanAccountScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const accountId = params.accountId as string;

  const { data: accounts, isLoading } = useMyLoanAccounts();
  const account = accounts?.find(a => a.id === accountId);

  if (isLoading || !account) {
    return (
      <SafeAreaView style={styles.safe}>
        <View style={styles.centered}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      </SafeAreaView>
    );
  }

  const isClosed = account.status === 'CLOSED';

  const formatCurrency = (val: number) => `₹${Math.round(Number(val)).toLocaleString()}`;
  const formatDate = (d?: string) =>
    d ? new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : '—';

  return (
    <SafeAreaView style={styles.safe} edges={['bottom']}>
      <ScrollView style={styles.scroll} contentContainerStyle={styles.content}>

        {/* Account header */}
        {isClosed ? (
          <View style={styles.header}>
            <View style={styles.iconCircleSuccess}>
              <Ionicons name="ribbon-outline" size={28} color={colors.success} />
            </View>
            <Text style={styles.title}>Loan Fully Repaid 🎉</Text>
            <Text style={styles.subtitle}>Congratulations! Your loan has been completely paid off.</Text>
          </View>
        ) : (
          <View style={styles.header}>
            <Text style={styles.accountNumber}>{account.account_number}</Text>
            <Text style={styles.statusBadge}>● ACTIVE</Text>
          </View>
        )}

        {/* Financial summary — backend values only, no recalculation on device */}
        <Card style={styles.card}>
          <Text style={styles.sectionLabel}>Loan Summary</Text>

          {[
            ['Principal',             formatCurrency(account.principal_amount)],
            ['Total Interest',        formatCurrency(account.total_interest_due)],
            ['Total Amount Due',      formatCurrency(account.total_amount_due)],
          ].map(([label, value], i, arr) => (
            <React.Fragment key={label}>
              <View style={styles.row}>
                <Text style={styles.rowLabel}>{label}</Text>
                <Text style={styles.rowValue}>{value}</Text>
              </View>
              {i < arr.length - 1 && <View style={styles.divider} />}
            </React.Fragment>
          ))}
        </Card>

        {!isClosed && (
          <Card style={styles.card}>
            <Text style={styles.sectionLabel}>Outstanding Balance</Text>

            {[
              ['Outstanding Principal', formatCurrency(account.outstanding_principal)],
              ['Outstanding Interest',  formatCurrency(account.outstanding_interest)],
              ['Next Due Date',         formatDate(account.next_due_date)],
            ].map(([label, value], i, arr) => (
              <React.Fragment key={label}>
                <View style={styles.row}>
                  <Text style={styles.rowLabel}>{label}</Text>
                  <Text style={[styles.rowValue, label === 'Next Due Date' && styles.dueDateValue]}>
                    {value}
                  </Text>
                </View>
                {i < arr.length - 1 && <View style={styles.divider} />}
              </React.Fragment>
            ))}
          </Card>
        )}

        {!isClosed && (
          <Button
            title="Make Payment"
            onPress={() => router.push(`/(app)/loans/payment?accountId=${accountId}`)}
            style={styles.paymentButton}
          />
        )}

        <Button
          title="View Repayment Schedule"
          onPress={() => router.push(`/(app)/loans/repayment-schedule?accountId=${accountId}`)}
          variant={isClosed ? 'primary' : 'outline'}
          style={styles.scheduleButton}
        />

      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  centered: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  scroll: { flex: 1 },
  content: { padding: spacing.lg, paddingBottom: spacing['4xl'] },
  header: { alignItems: 'center', marginBottom: spacing.xl, marginTop: spacing.lg },
  iconCircleSuccess: {
    width: 64, height: 64, borderRadius: 32,
    backgroundColor: 'rgba(34,197,94,0.1)',
    alignItems: 'center', justifyContent: 'center', marginBottom: spacing.md,
  },
  title: { ...typography.h2, color: colors.textPrimary, textAlign: 'center', marginBottom: spacing.xs },
  subtitle: { ...typography.body, color: colors.textSecondary, textAlign: 'center', paddingHorizontal: spacing.xl },
  accountNumber: { ...typography.h3, color: colors.textPrimary, letterSpacing: 1, marginBottom: spacing.xs },
  statusBadge: { ...typography.labelSmall, color: colors.success, fontWeight: '700', letterSpacing: 0.5 },
  sectionLabel: {
    ...typography.labelSmall, color: colors.textSecondary,
    textTransform: 'uppercase', letterSpacing: 0.8,
    marginBottom: spacing.md,
  },
  card: { padding: spacing.lg, marginBottom: spacing.lg },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: spacing.sm },
  rowLabel: { ...typography.body, color: colors.textSecondary, flex: 1 },
  rowValue: { ...typography.body, color: colors.textPrimary, fontWeight: '500', flex: 1, textAlign: 'right' },
  dueDateValue: { color: colors.warning, fontWeight: '600' },
  divider: { height: 1, backgroundColor: colors.border },
  paymentButton: { marginTop: spacing.md },
  scheduleButton: { marginTop: spacing.sm },
});
