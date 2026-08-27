import React from 'react';
import { View, Text, StyleSheet, ScrollView, Pressable } from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { colors } from '@/theme/colors';
import { spacing } from '@/theme/spacing';
import { typography } from '@/theme/typography';

const DASHBOARD_FIXTURE = {
  availableBalance: 25000,
  activeLoan: {
    amount: 75000,
    emi: 6600,
  },
  recentActivity: [
    { id: '1', type: 'EMI Paid', amount: -6600, date: '25 Aug 2026' },
    { id: '2', type: 'Added to Wallet', amount: 10000, date: '20 Aug 2026' },
    { id: '3', type: 'Loan Disbursed', amount: 75000, date: '15 Aug 2026' },
  ],
};

export default function DashboardScreen() {
  const router = useRouter();

  return (
    <SafeAreaView style={styles.safe} edges={['left', 'right']}>
      <ScrollView style={styles.scroll} contentContainerStyle={styles.content}>
        
        {/* Wallet Balance Card */}
        <Card style={styles.walletCard}>
          <Text style={styles.walletLabel}>Available Balance</Text>
          <Text style={styles.walletBalance}>₹{DASHBOARD_FIXTURE.availableBalance.toLocaleString()}</Text>
          
          <View style={styles.actionButtons}>
            <Button
              title="Add Money"
              onPress={() => router.push('/(app)/wallet/add-money')}
              style={styles.actionButton}
            />
            <View style={{ width: spacing.md }} />
            <Button
              title="Withdraw"
              variant="secondary"
              onPress={() => router.push('/(app)/wallet/withdraw')}
              style={styles.actionButton}
            />
          </View>
        </Card>

        {/* Active Loan Card */}
        <Text style={styles.sectionTitle}>Active Loan</Text>
        <Card style={styles.loanCard}>
          <View style={styles.loanHeader}>
            <Text style={styles.loanAmount}>₹{DASHBOARD_FIXTURE.activeLoan.amount.toLocaleString()}</Text>
            <View style={styles.loanBadge}>
              <Text style={styles.loanBadgeText}>Active</Text>
            </View>
          </View>
          <Text style={styles.loanEmi}>EMI: ₹{DASHBOARD_FIXTURE.activeLoan.emi.toLocaleString()}/mo</Text>
          <Button
            title="View Details"
            variant="text"
            onPress={() => router.push('/(app)/loans/my-loans')}
            style={styles.loanDetailsButton}
          />
        </Card>

        {/* Recent Activity */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Recent Activity</Text>
          <Pressable onPress={() => router.push('/(app)/wallet/transactions')}>
            <Text style={styles.seeAllText}>See All</Text>
          </Pressable>
        </View>

        <Card style={styles.activityCard}>
          {DASHBOARD_FIXTURE.recentActivity.map((item, index) => (
            <View key={item.id}>
              <View style={styles.activityItem}>
                <View style={styles.activityLeft}>
                  <View style={[
                    styles.activityIcon,
                    { backgroundColor: item.amount > 0 ? 'rgba(34, 197, 94, 0.1)' : 'rgba(239, 68, 68, 0.1)' }
                  ]}>
                    <Ionicons 
                      name={item.amount > 0 ? "arrow-down" : "arrow-up"} 
                      size={20} 
                      color={item.amount > 0 ? colors.success : colors.error} 
                    />
                  </View>
                  <View>
                    <Text style={styles.activityTitle}>{item.type}</Text>
                    <Text style={styles.activityDate}>{item.date}</Text>
                  </View>
                </View>
                <Text style={[
                  styles.activityAmount,
                  { color: item.amount > 0 ? colors.success : colors.textPrimary }
                ]}>
                  {item.amount > 0 ? '+' : ''}₹{Math.abs(item.amount).toLocaleString()}
                </Text>
              </View>
              {index < DASHBOARD_FIXTURE.recentActivity.length - 1 && (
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
  walletCard: {
    backgroundColor: colors.primary,
    marginBottom: spacing.xl,
    padding: spacing.xl,
  },
  walletLabel: {
    ...typography.body,
    color: 'rgba(255, 255, 255, 0.8)',
    marginBottom: spacing.xs,
  },
  walletBalance: {
    ...typography.displayMedium,
    color: '#fff',
    marginBottom: spacing.xl,
  },
  actionButtons: {
    flexDirection: 'row',
  },
  actionButton: {
    flex: 1,
    backgroundColor: '#fff',
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.md,
    marginTop: spacing.lg,
  },
  sectionTitle: {
    ...typography.h3,
    color: colors.textPrimary,
  },
  seeAllText: {
    ...typography.body,
    color: colors.primary,
    fontWeight: '500',
  },
  loanCard: {
    marginBottom: spacing.xl,
    padding: spacing.lg,
  },
  loanHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: spacing.sm,
  },
  loanAmount: {
    ...typography.h1,
    color: colors.textPrimary,
  },
  loanBadge: {
    backgroundColor: 'rgba(34, 197, 94, 0.1)',
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
    borderRadius: spacing.sm,
  },
  loanBadgeText: {
    ...typography.labelSmall,
    color: colors.success,
  },
  loanEmi: {
    ...typography.bodyLarge,
    color: colors.textSecondary,
    marginBottom: spacing.md,
  },
  loanDetailsButton: {
    alignSelf: 'flex-start',
    paddingHorizontal: 0,
  },
  activityCard: {
    padding: 0,
  },
  activityItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: spacing.lg,
  },
  activityLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  activityIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
  },
  activityTitle: {
    ...typography.bodyLarge,
    color: colors.textPrimary,
  },
  activityDate: {
    ...typography.labelSmall,
    color: colors.textSecondary,
    marginTop: 2,
  },
  activityAmount: {
    ...typography.bodyLarge,
    fontWeight: '600',
  },
  divider: {
    height: 1,
    backgroundColor: colors.border,
    marginLeft: 72, // 40 (icon) + 16 (margin) + 16 (padding)
  },
});
