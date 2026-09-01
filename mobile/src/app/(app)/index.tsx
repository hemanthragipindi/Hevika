import React from 'react';
import { View, Text, StyleSheet, ScrollView, Pressable, RefreshControl } from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { colors } from '@/theme/colors';
import { spacing } from '@/theme/spacing';
import { typography } from '@/theme/typography';
import { useBorrowerJourney } from '@/hooks/useBorrowerJourney';
import { JourneyStage } from '@hevika/shared';

export default function DashboardScreen() {
  const router = useRouter();
  const { stage, journeyData, isLoading, queries } = useBorrowerJourney();
  
  const { credit, loans, profile } = journeyData;
  const activeLoan = loans?.find(l => l.status === 'ACTIVE' || l.status === 'DEFAULT');

  const onRefresh = () => {
    queries.credit.refetch();
    queries.loans.refetch();
    queries.profile.refetch();
    queries.applications.refetch();
  };

  const renderKycPending = () => (
    <Card style={styles.kycCard}>
      <View style={styles.kycHeader}>
        <Ionicons name="document-text" size={32} color={colors.primary} />
        <View style={styles.kycHeaderText}>
          <Text style={styles.kycTitle}>Complete KYC</Text>
          <Text style={styles.kycDesc}>Verify your identity to unlock your credit limit.</Text>
        </View>
      </View>
      <Button
        title="Start KYC"
        onPress={() => router.push('/(app)/documents')}
      />
    </Card>
  );

  const renderKycUnderReview = () => (
    <Card style={styles.kycCard}>
      <View style={styles.kycHeader}>
        <Ionicons name="time" size={32} color={colors.warning} />
        <View style={styles.kycHeaderText}>
          <Text style={styles.kycTitle}>KYC Under Review</Text>
          <Text style={styles.kycDesc}>Your documents are being verified by our team.</Text>
        </View>
      </View>
      <Button
        title="Check Status"
        variant="secondary"
        onPress={() => router.push('/(app)/documents')}
      />
    </Card>
  );

  const renderCreditCard = () => {
    if (!credit) return null;
    
    return (
      <Card style={styles.walletCard}>
        <View style={styles.walletHeader}>
          <View>
            <Text style={styles.walletLabel}>Available Credit</Text>
            <Text style={styles.walletBalance}>₹{credit.available_credit.toLocaleString()}</Text>
          </View>
          <Ionicons name="card" size={32} color="rgba(255,255,255,0.8)" />
        </View>

        <View style={styles.creditStats}>
          <View style={styles.statItem}>
            <Text style={styles.statLabel}>Approved Limit</Text>
            <Text style={styles.statValue}>₹{credit.approved_limit.toLocaleString()}</Text>
          </View>
          <View style={styles.statDivider} />
          <View style={styles.statItem}>
            <Text style={styles.statLabel}>Outstanding</Text>
            <Text style={styles.statValue}>₹{credit.outstanding_exposure.toLocaleString()}</Text>
          </View>
        </View>
        
        <View style={styles.actionButtons}>
          <Button
            title="Get Loan"
            onPress={() => router.push('/(app)/loans')}
            style={styles.actionButton}
          />
        </View>
      </Card>
    );
  };

  const renderActiveLoan = () => {
    if (!activeLoan) return null;

    return (
      <View>
        <Text style={styles.sectionTitle}>Active Loan</Text>
        <Card style={styles.loanCard}>
          <View style={styles.loanHeader}>
            <Text style={styles.loanAmount}>₹{activeLoan.principal_balance.toLocaleString()}</Text>
            <View style={styles.loanBadge}>
              <Text style={styles.loanBadgeText}>Active</Text>
            </View>
          </View>
          <Text style={styles.loanEmi}>Next EMI: ₹{activeLoan.emi_amount.toLocaleString()}/mo</Text>
          
          <Button
            title="Manage Loan"
            variant="secondary"
            onPress={() => router.push('/(app)/loans')}
            style={{ width: '100%' }}
          />
        </Card>
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.safe} edges={['left', 'right']}>
      <ScrollView 
        style={styles.scroll} 
        contentContainerStyle={styles.content}
        refreshControl={<RefreshControl refreshing={isLoading} onRefresh={onRefresh} />}
      >
        <Text style={styles.greeting}>Welcome, {profile?.full_name?.split(' ')[0] || 'User'}</Text>
        
        {stage === 'NEEDS_KYC' && renderKycPending()}
        {stage === 'KYC_UNDER_REVIEW' && renderKycUnderReview()}
        
        {(stage !== 'NEEDS_KYC' && stage !== 'KYC_UNDER_REVIEW') && renderCreditCard()}

        {activeLoan && renderActiveLoan()}
        
        {!activeLoan && stage === 'CREDIT_AVAILABLE' && (
          <View style={styles.emptyLoanState}>
            <Ionicons name="cash-outline" size={48} color={colors.textTertiary} />
            <Text style={styles.emptyLoanTitle}>No Active Loans</Text>
            <Text style={styles.emptyLoanText}>You can apply for a loan using your available credit limit.</Text>
          </View>
        )}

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
  greeting: {
    ...typography.h3,
    color: colors.textPrimary,
    marginBottom: spacing.lg,
  },
  kycCard: {
    marginBottom: spacing.xl,
  },
  kycHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.lg,
  },
  kycHeaderText: {
    marginLeft: spacing.md,
    flex: 1,
  },
  kycTitle: {
    ...typography.h3,
    color: colors.textPrimary,
  },
  kycDesc: {
    ...typography.body,
    color: colors.textSecondary,
    marginTop: 2,
  },
  walletCard: {
    backgroundColor: colors.primary,
    marginBottom: spacing.xl,
    padding: spacing.xl,
  },
  walletHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: spacing.xl,
  },
  walletLabel: {
    ...typography.body,
    color: 'rgba(255, 255, 255, 0.8)',
    marginBottom: spacing.xs,
  },
  walletBalance: {
    ...typography.displayMedium,
    color: '#fff',
  },
  creditStats: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.xl,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 8,
    padding: spacing.md,
  },
  statItem: {
    flex: 1,
  },
  statDivider: {
    width: 1,
    height: 30,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    marginHorizontal: spacing.md,
  },
  statLabel: {
    ...typography.labelSmall,
    color: 'rgba(255, 255, 255, 0.8)',
    marginBottom: 4,
  },
  statValue: {
    ...typography.bodyLarge,
    color: '#fff',
    fontWeight: '600',
  },
  actionButtons: {
    flexDirection: 'row',
  },
  actionButton: {
    flex: 1,
    backgroundColor: '#fff',
  },
  sectionTitle: {
    ...typography.h3,
    color: colors.textPrimary,
    marginBottom: spacing.md,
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
    marginBottom: spacing.lg,
  },
  emptyLoanState: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing['4xl'],
    marginTop: spacing.xl,
  },
  emptyLoanTitle: {
    ...typography.h3,
    color: colors.textPrimary,
    marginTop: spacing.md,
    marginBottom: spacing.xs,
  },
  emptyLoanText: {
    ...typography.body,
    color: colors.textSecondary,
    textAlign: 'center',
  },
});
