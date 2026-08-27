import React from 'react';
import { View, Text, StyleSheet, ScrollView } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { colors } from '@/theme/colors';
import { spacing } from '@/theme/spacing';
import { typography } from '@/theme/typography';

const OFFER_DETAILS_FIXTURE = {
  id: 'offer_1',
  amount: 100000,
  tenure: 12,
  emi: 8791,
  interest: '10.5% p.a.',
  lender: 'HDFC Bank',
  processingFee: 1500,
  totalRepayment: 105492,
  apr: '11.2%',
};

export default function OfferDetailsScreen() {
  const { id } = useLocalSearchParams();
  const router = useRouter();

  return (
    <SafeAreaView style={styles.safe} edges={['bottom']}>
      <ScrollView style={styles.scroll} contentContainerStyle={styles.content}>
        
        <View style={styles.header}>
          <Text style={styles.title}>Loan Offer</Text>
          <Text style={styles.subtitle}>Review the offer details carefully before accepting.</Text>
        </View>

        <Card style={styles.card}>
          <View style={styles.amountContainer}>
            <Text style={styles.amountLabel}>Loan Amount</Text>
            <Text style={styles.amountValue}>₹{OFFER_DETAILS_FIXTURE.amount.toLocaleString()}</Text>
            <Text style={styles.lenderName}>by {OFFER_DETAILS_FIXTURE.lender}</Text>
          </View>
        </Card>

        <Text style={styles.sectionTitle}>Key Terms</Text>
        <Card style={styles.detailsCard}>
          <View style={styles.row}>
            <Text style={styles.label}>Interest Rate</Text>
            <Text style={styles.value}>{OFFER_DETAILS_FIXTURE.interest}</Text>
          </View>
          <View style={styles.divider} />
          <View style={styles.row}>
            <Text style={styles.label}>Tenure</Text>
            <Text style={styles.value}>{OFFER_DETAILS_FIXTURE.tenure} Months</Text>
          </View>
          <View style={styles.divider} />
          <View style={styles.row}>
            <Text style={styles.label}>Monthly EMI</Text>
            <Text style={styles.value}>₹{OFFER_DETAILS_FIXTURE.emi.toLocaleString()}</Text>
          </View>
        </Card>

        <Text style={styles.sectionTitle}>Fees & Charges</Text>
        <Card style={styles.detailsCard}>
          <View style={styles.row}>
            <Text style={styles.label}>Processing Fee</Text>
            <Text style={styles.value}>₹{OFFER_DETAILS_FIXTURE.processingFee.toLocaleString()}</Text>
          </View>
          <View style={styles.divider} />
          <View style={styles.row}>
            <Text style={styles.label}>Annual Percentage Rate (APR)</Text>
            <Text style={styles.value}>{OFFER_DETAILS_FIXTURE.apr}</Text>
          </View>
          <View style={styles.divider} />
          <View style={styles.row}>
            <Text style={styles.label}>Total Repayment</Text>
            <Text style={styles.value}>₹{OFFER_DETAILS_FIXTURE.totalRepayment.toLocaleString()}</Text>
          </View>
        </Card>

      </ScrollView>

      <View style={styles.footer}>
        <Button
          title="Accept Offer"
          onPress={() => router.push('/(app)/loans/offer/accepted')}
        />
      </View>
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
    marginBottom: spacing.xl,
  },
  title: {
    ...typography.h2,
    color: colors.textPrimary,
    marginBottom: spacing.xs,
  },
  subtitle: {
    ...typography.body,
    color: colors.textSecondary,
  },
  card: {
    padding: spacing.xl,
    alignItems: 'center',
    marginBottom: spacing.xl,
  },
  amountContainer: {
    alignItems: 'center',
  },
  amountLabel: {
    ...typography.body,
    color: colors.textSecondary,
    marginBottom: spacing.xs,
  },
  amountValue: {
    ...typography.displayMedium,
    color: colors.textPrimary,
    marginBottom: spacing.xs,
  },
  lenderName: {
    ...typography.labelSmall,
    color: colors.primary,
  },
  sectionTitle: {
    ...typography.h3,
    color: colors.textPrimary,
    marginBottom: spacing.md,
  },
  detailsCard: {
    padding: spacing.lg,
    marginBottom: spacing.xl,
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
  },
  divider: {
    height: 1,
    backgroundColor: colors.border,
    marginVertical: spacing.sm,
  },
  footer: {
    padding: spacing.lg,
    paddingBottom: spacing.xl,
    backgroundColor: colors.surface,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
});
