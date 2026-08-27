import React from 'react';
import { View, Text, StyleSheet, ScrollView, ActivityIndicator } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { Card } from '@/components/ui/Card';
import { colors } from '@/theme/colors';
import { spacing } from '@/theme/spacing';
import { typography } from '@/theme/typography';
import { useRepaymentSchedule } from '@/hooks/useServicing';
import { RepaymentScheduleResponse } from '@/types/servicing';

const STATUS_CONFIG = {
  PAID:    { color: colors.success, icon: 'checkmark-circle' as const,  label: 'Paid' },
  PARTIAL: { color: colors.warning, icon: 'time-outline' as const,       label: 'Partial' },
  PENDING: { color: colors.textSecondary, icon: 'ellipse-outline' as const, label: 'Pending' },
} as const;

export default function RepaymentScheduleScreen() {
  const params = useLocalSearchParams();
  const accountId = params.accountId as string;

  const { data: schedule, isLoading } = useRepaymentSchedule(accountId);

  const formatCurrency = (val: number) => `₹${Math.round(Number(val)).toLocaleString()}`;
  const formatDate = (d: string) =>
    new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });

  if (isLoading) {
    return (
      <SafeAreaView style={styles.safe}>
        <View style={styles.centered}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      </SafeAreaView>
    );
  }

  if (!schedule || schedule.length === 0) {
    return (
      <SafeAreaView style={styles.safe}>
        <View style={styles.centered}>
          <Text style={styles.emptyText}>No repayment schedule found.</Text>
        </View>
      </SafeAreaView>
    );
  }

  const paidCount  = schedule.filter(s => s.status === 'PAID').length;
  const totalCount = schedule.length;

  return (
    <SafeAreaView style={styles.safe} edges={['bottom']}>
      <ScrollView style={styles.scroll} contentContainerStyle={styles.content}>

        {/* Progress summary */}
        <View style={styles.summary}>
          <Text style={styles.summaryText}>{paidCount} of {totalCount} instalments paid</Text>
          <View style={styles.progressBar}>
            <View style={[styles.progressFill, { width: `${(paidCount / totalCount) * 100}%` as any }]} />
          </View>
        </View>

        {/* Schedule rows — status and amounts sourced entirely from backend */}
        {schedule.map((item: RepaymentScheduleResponse) => {
          const cfg = STATUS_CONFIG[item.status] ?? STATUS_CONFIG.PENDING;
          return (
            <Card key={item.id} style={styles.card}>
              <View style={styles.cardHeader}>
                <View style={styles.installmentBadge}>
                  <Text style={styles.installmentNum}>EMI #{item.installment_number}</Text>
                </View>
                <View style={styles.statusRow}>
                  <Ionicons name={cfg.icon} size={16} color={cfg.color} />
                  <Text style={[styles.statusLabel, { color: cfg.color }]}>{cfg.label}</Text>
                </View>
              </View>

              <View style={styles.dueDateRow}>
                <Ionicons name="calendar-outline" size={14} color={colors.textSecondary} />
                <Text style={styles.dueDateText}>Due {formatDate(item.due_date)}</Text>
                {item.paid_date && (
                  <Text style={styles.paidDateText}>· Paid {formatDate(item.paid_date)}</Text>
                )}
              </View>

              <View style={styles.amounts}>
                <View style={styles.amountCol}>
                  <Text style={styles.amountLabel}>Principal</Text>
                  <Text style={styles.amountValue}>{formatCurrency(item.principal_component)}</Text>
                </View>
                <View style={styles.amountCol}>
                  <Text style={styles.amountLabel}>Interest</Text>
                  <Text style={styles.amountValue}>{formatCurrency(item.interest_component)}</Text>
                </View>
                <View style={styles.amountCol}>
                  <Text style={styles.amountLabel}>Total</Text>
                  <Text style={[styles.amountValue, styles.totalValue]}>{formatCurrency(item.total_due)}</Text>
                </View>
              </View>

              {/* Show partial payment progress */}
              {item.status === 'PARTIAL' && (
                <View style={styles.partialRow}>
                  <Text style={styles.partialText}>
                    Paid {formatCurrency(item.amount_paid)} of {formatCurrency(item.total_due)}
                  </Text>
                </View>
              )}
            </Card>
          );
        })}

      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  centered: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  scroll: { flex: 1 },
  content: { padding: spacing.lg, paddingBottom: spacing['4xl'] },
  emptyText: { ...typography.body, color: colors.textSecondary },
  summary: { marginBottom: spacing.xl },
  summaryText: { ...typography.body, color: colors.textSecondary, marginBottom: spacing.sm },
  progressBar: {
    height: 6, backgroundColor: colors.border, borderRadius: 3, overflow: 'hidden',
  },
  progressFill: { height: '100%', backgroundColor: colors.primary, borderRadius: 3 },
  card: { padding: spacing.md, marginBottom: spacing.md },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: spacing.xs },
  installmentBadge: {
    backgroundColor: 'rgba(37,99,235,0.08)', borderRadius: spacing.xs,
    paddingHorizontal: spacing.sm, paddingVertical: 2,
  },
  installmentNum: { ...typography.labelSmall, color: colors.primary, fontWeight: '600' },
  statusRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  statusLabel: { ...typography.labelSmall, fontWeight: '600' },
  dueDateRow: { flexDirection: 'row', alignItems: 'center', gap: 4, marginBottom: spacing.md },
  dueDateText: { ...typography.labelSmall, color: colors.textSecondary },
  paidDateText: { ...typography.labelSmall, color: colors.success },
  amounts: { flexDirection: 'row', justifyContent: 'space-between' },
  amountCol: { flex: 1, alignItems: 'center' },
  amountLabel: { ...typography.labelSmall, color: colors.textSecondary, marginBottom: 2 },
  amountValue: { ...typography.body, color: colors.textPrimary, fontWeight: '500' },
  totalValue: { color: colors.primary, fontWeight: '700' },
  partialRow: {
    marginTop: spacing.sm, paddingTop: spacing.sm,
    borderTopWidth: 1, borderTopColor: colors.border,
  },
  partialText: { ...typography.labelSmall, color: colors.warning, textAlign: 'center' },
});
