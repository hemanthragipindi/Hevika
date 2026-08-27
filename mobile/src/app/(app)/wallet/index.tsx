import React from 'react';
import {
  View,
  Text,
  ScrollView,
  RefreshControl,
  Pressable,
  StyleSheet,
  ActivityIndicator,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useWallet, useWalletTransactions } from '@/hooks/useWallet';
import { WalletCard } from '@/components/cards/WalletCard';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { colors } from '@/theme/colors';
import { spacing } from '@/theme/spacing';
import { typography } from '@/theme/typography';

export default function WalletScreen() {
  const router = useRouter();
  const wallet = useWallet();
  const transactions = useWalletTransactions();

  const isRefreshing = wallet.isRefetching || transactions.isRefetching;

  const handleRefresh = () => {
    wallet.refetch();
    transactions.refetch();
  };

  const recentTransactions = transactions.data?.slice(0, 5) || [];

  return (
    <ScrollView
      style={styles.scroll}
      contentContainerStyle={styles.content}
      refreshControl={
        <RefreshControl
          refreshing={isRefreshing}
          onRefresh={handleRefresh}
          tintColor={colors.primary}
          colors={[colors.primary]}
        />
      }
    >
      {/* Balance Card */}
      {wallet.isLoading ? (
        <Card style={styles.loadingCard}>
          <ActivityIndicator color={colors.primary} />
        </Card>
      ) : wallet.data ? (
        <WalletCard
          balance={wallet.data.balance}
          currency={wallet.data.currency}
          status={wallet.data.status}
        />
      ) : wallet.isError ? (
        <Card>
          <Text style={styles.errorText}>Unable to load wallet</Text>
        </Card>
      ) : null}

      {/* Recent Transactions */}
      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Recent Transactions</Text>
          {recentTransactions.length > 0 && (
            <Pressable onPress={() => router.push('/(app)/wallet/transactions')}>
              <Text style={styles.viewAll}>View All</Text>
            </Pressable>
          )}
        </View>

        {transactions.isLoading ? (
          <Card style={styles.loadingCard}>
            <ActivityIndicator color={colors.primary} />
          </Card>
        ) : recentTransactions.length === 0 ? (
          <Card>
            <Text style={styles.emptyText}>No transactions yet</Text>
          </Card>
        ) : (
          recentTransactions.map((tx) => {
            const isCredit = tx.entry_type === 'CREDIT';
            const formatted = new Intl.NumberFormat('en-IN', {
              style: 'currency',
              currency: tx.currency || 'INR',
            }).format(tx.amount);

            return (
              <Card key={tx.id} style={styles.txCard}>
                <View style={styles.txRow}>
                  <View style={styles.txInfo}>
                    <Text style={styles.txType}>{tx.type.replace(/_/g, ' ')}</Text>
                    <Text style={styles.txDate}>
                      {new Date(tx.created_at).toLocaleDateString('en-IN', {
                        day: 'numeric',
                        month: 'short',
                        year: 'numeric',
                      })}
                    </Text>
                  </View>
                  <Text
                    style={[
                      styles.txAmount,
                      { color: isCredit ? colors.success : colors.error },
                    ]}
                  >
                    {isCredit ? '+' : '-'}{formatted}
                  </Text>
                </View>
              </Card>
            );
          })
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    padding: spacing.lg,
    paddingBottom: spacing['4xl'],
  },
  loadingCard: {
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 100,
  },
  errorText: {
    ...typography.body,
    color: colors.error,
    textAlign: 'center',
  },
  emptyText: {
    ...typography.body,
    color: colors.textSecondary,
    textAlign: 'center',
    paddingVertical: spacing.xl,
  },
  section: {
    marginTop: spacing.xl,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  sectionTitle: {
    ...typography.h3,
    color: colors.textPrimary,
  },
  viewAll: {
    ...typography.label,
    color: colors.primary,
  },
  txCard: {
    marginBottom: spacing.sm,
  },
  txRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  txInfo: {
    flex: 1,
  },
  txType: {
    ...typography.label,
    color: colors.textPrimary,
    textTransform: 'capitalize',
  },
  txDate: {
    ...typography.bodySmall,
    color: colors.textSecondary,
    marginTop: 2,
  },
  txAmount: {
    ...typography.h3,
  },
});
