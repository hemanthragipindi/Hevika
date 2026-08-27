import React from 'react';
import { View, Text, FlatList, StyleSheet, ActivityIndicator } from 'react-native';
import { useWalletTransactions } from '@/hooks/useWallet';
import { Card } from '@/components/ui/Card';
import { colors } from '@/theme/colors';
import { spacing } from '@/theme/spacing';
import { typography } from '@/theme/typography';
import { WalletTransactionResponse } from '@/types/wallet';

function TransactionItem({ tx }: { tx: WalletTransactionResponse }) {
  const isCredit = tx.entry_type === 'CREDIT';
  const formatted = new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: tx.currency || 'INR',
  }).format(tx.amount);

  return (
    <Card style={styles.txCard}>
      <View style={styles.txRow}>
        <View style={styles.txInfo}>
          <Text style={styles.txType}>{tx.type.replace(/_/g, ' ')}</Text>
          <Text style={styles.txDescription}>
            {tx.description || tx.reference || '—'}
          </Text>
          <Text style={styles.txDate}>
            {new Date(tx.created_at).toLocaleDateString('en-IN', {
              day: 'numeric',
              month: 'short',
              year: 'numeric',
              hour: '2-digit',
              minute: '2-digit',
            })}
          </Text>
        </View>
        <View style={styles.txAmountContainer}>
          <Text
            style={[
              styles.txAmount,
              { color: isCredit ? colors.success : colors.error },
            ]}
          >
            {isCredit ? '+' : '-'}{formatted}
          </Text>
          <Text
            style={[
              styles.txStatus,
              {
                color:
                  tx.status === 'COMPLETED'
                    ? colors.success
                    : tx.status === 'FAILED'
                    ? colors.error
                    : colors.warning,
              },
            ]}
          >
            {tx.status}
          </Text>
        </View>
      </View>
    </Card>
  );
}

export default function TransactionsScreen() {
  const transactions = useWalletTransactions();

  if (transactions.isLoading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  return (
    <FlatList
      data={transactions.data || []}
      keyExtractor={(item) => item.id}
      renderItem={({ item }) => <TransactionItem tx={item} />}
      contentContainerStyle={styles.list}
      ListEmptyComponent={
        <View style={styles.centered}>
          <Text style={styles.emptyText}>No transactions yet</Text>
        </View>
      }
      refreshing={transactions.isRefetching}
      onRefresh={() => transactions.refetch()}
    />
  );
}

const styles = StyleSheet.create({
  list: {
    padding: spacing.lg,
    paddingBottom: spacing['4xl'],
  },
  centered: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: colors.background,
    paddingTop: spacing['4xl'],
  },
  emptyText: {
    ...typography.body,
    color: colors.textSecondary,
  },
  txCard: {
    marginBottom: spacing.md,
  },
  txRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  txInfo: {
    flex: 1,
    marginRight: spacing.md,
  },
  txType: {
    ...typography.label,
    color: colors.textPrimary,
    textTransform: 'capitalize',
  },
  txDescription: {
    ...typography.bodySmall,
    color: colors.textSecondary,
    marginTop: 2,
  },
  txDate: {
    ...typography.caption,
    color: colors.textTertiary,
    marginTop: 4,
  },
  txAmountContainer: {
    alignItems: 'flex-end',
  },
  txAmount: {
    ...typography.h3,
  },
  txStatus: {
    ...typography.caption,
    marginTop: 4,
    textTransform: 'uppercase',
  },
});
