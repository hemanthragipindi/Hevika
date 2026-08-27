import React from 'react';
import { View, Text, StyleSheet, ActivityIndicator } from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { useIsFocused } from '@react-navigation/native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { colors } from '@/theme/colors';
import { spacing } from '@/theme/spacing';
import { typography } from '@/theme/typography';
import { useDisbursement, useMyLoanAccounts } from '@/hooks/useServicing';

export default function DisbursementScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const offerId = params.offerId as string;

  // Tie polling to screen focus — stops when user leaves this screen
  const screenActive = useIsFocused();

  const {
    data: disbursement,
    isLoading: disbLoading,
    error: disbError,
    refetch,
    isFetching,
    pollExhausted,
  } = useDisbursement(offerId, screenActive);

  // Load loan accounts to find the one linked to this offer once disbursed
  const { data: loanAccounts } = useMyLoanAccounts();
  const linkedAccount = loanAccounts?.find(a => a.offer_id === offerId);

  const is404 = (disbError as any)?.response?.status === 404;
  const isCompleted = disbursement?.status === 'COMPLETED';

  const formatCurrency = (val?: number) =>
    val != null ? `₹${Math.round(Number(val)).toLocaleString()}` : '—';

  // Awaiting disbursement (no record yet)
  if (disbLoading && !disbursement && !disbError) {
    return (
      <SafeAreaView style={styles.safe}>
        <View style={styles.centered}>
          <ActivityIndicator size="large" color={colors.primary} />
          <Text style={styles.loadingText}>Loading disbursement status...</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safe} edges={['bottom']}>
      <View style={styles.content}>

        {/* Awaiting state (404 — no disbursement record yet) */}
        {(is404 || (!disbursement && !disbLoading)) && (
          <>
            <View style={styles.iconCircleWarning}>
              <Ionicons name="hourglass-outline" size={32} color={colors.warning} />
            </View>
            <Text style={styles.title}>Awaiting Disbursement</Text>
            <Text style={styles.subtitle}>
              Your loan offer has been accepted. Funds will be credited to your account once disbursement is processed.
            </Text>

            {/* Auto-polling active */}
            {screenActive && !pollExhausted && (
              <View style={styles.pollingRow}>
                <ActivityIndicator size="small" color={colors.textSecondary} />
                <Text style={styles.pollingText}>Checking for updates...</Text>
              </View>
            )}

            {/* Polling exhausted — give user manual control */}
            {pollExhausted && (
              <View style={styles.exhaustedBlock}>
                <Text style={styles.exhaustedText}>
                  We’re still waiting for funds to be released.
                </Text>
                <Button
                  title={isFetching ? 'Checking...' : 'Check Again'}
                  onPress={() => refetch()}
                  disabled={isFetching}
                  style={styles.checkAgainButton}
                />
              </View>
            )}
          </>
        )}

        {/* Completed state */}
        {isCompleted && (
          <>
            <View style={styles.iconCircleSuccess}>
              <Ionicons name="checkmark-circle" size={32} color={colors.success} />
            </View>
            <Text style={styles.title}>Funds Credited!</Text>
            <Text style={styles.subtitle}>
              Your loan amount has been disbursed successfully.
            </Text>

            <Card style={styles.card}>
              <View style={styles.row}>
                <Text style={styles.rowLabel}>Amount Disbursed</Text>
                <Text style={styles.rowValue}>{formatCurrency(disbursement?.amount)}</Text>
              </View>
              <View style={styles.divider} />
              <View style={styles.row}>
                <Text style={styles.rowLabel}>Date</Text>
                <Text style={styles.rowValue}>
                  {disbursement?.actual_date
                    ? new Date(disbursement.actual_date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
                    : '—'}
                </Text>
              </View>
              <View style={styles.divider} />
              <View style={styles.row}>
                <Text style={styles.rowLabel}>Reference</Text>
                <Text style={[styles.rowValue, styles.monospace]}>
                  {disbursement?.transaction_reference ?? '—'}
                </Text>
              </View>
            </Card>

            <Button
              title="View Loan Account"
              onPress={() => {
                if (linkedAccount) {
                  router.push(`/(app)/loans/loan-account?accountId=${linkedAccount.id}`);
                } else {
                  router.push('/(app)/loans/loan-accounts');
                }
              }}
              style={styles.button}
            />
          </>
        )}

      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  centered: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  loadingText: { ...typography.body, color: colors.textSecondary, marginTop: spacing.md },
  content: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: spacing.xl },
  iconCircleWarning: {
    width: 72, height: 72, borderRadius: 36,
    backgroundColor: 'rgba(234,179,8,0.1)',
    alignItems: 'center', justifyContent: 'center', marginBottom: spacing.lg,
  },
  iconCircleSuccess: {
    width: 72, height: 72, borderRadius: 36,
    backgroundColor: 'rgba(34,197,94,0.1)',
    alignItems: 'center', justifyContent: 'center', marginBottom: spacing.lg,
  },
  title: { ...typography.h2, color: colors.textPrimary, textAlign: 'center', marginBottom: spacing.xs },
  subtitle: { ...typography.body, color: colors.textSecondary, textAlign: 'center', marginBottom: spacing.xl, paddingHorizontal: spacing.lg },
  card: { width: '100%', padding: spacing.lg, marginBottom: spacing.xl },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', paddingVertical: spacing.sm },
  rowLabel: { ...typography.body, color: colors.textSecondary, flex: 1 },
  rowValue: { ...typography.body, color: colors.textPrimary, fontWeight: '500', flex: 1, textAlign: 'right' },
  monospace: { fontFamily: 'monospace', fontSize: 12 },
  divider: { height: 1, backgroundColor: colors.border },
  exhaustedBlock: { alignItems: 'center', marginTop: spacing.lg, gap: spacing.md },
  exhaustedText: { ...typography.body, color: colors.textSecondary, textAlign: 'center', paddingHorizontal: spacing.xl },
  checkAgainButton: { minWidth: 160 },
  button: { width: '100%' },
  pollingRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginTop: spacing.md },
  pollingText: { ...typography.labelSmall, color: colors.textSecondary },
});
