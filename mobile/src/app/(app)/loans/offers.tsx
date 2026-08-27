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

const OFFERS_FIXTURE = [
  {
    id: 'offer_1',
    amount: 100000,
    tenure: 12,
    emi: 8791,
    interest: '10.5% p.a.',
    lender: 'HDFC Bank',
  },
  {
    id: 'offer_2',
    amount: 100000,
    tenure: 24,
    emi: 4614,
    interest: '10.5% p.a.',
    lender: 'HDFC Bank',
  },
];

export default function OffersScreen() {
  const router = useRouter();

  return (
    <SafeAreaView style={styles.safe} edges={['bottom']}>
      <ScrollView style={styles.scroll} contentContainerStyle={styles.content}>
        
        <View style={styles.header}>
          <Text style={styles.title}>Available Offers</Text>
          <Text style={styles.subtitle}>Select an offer to view details and proceed.</Text>
        </View>

        {OFFERS_FIXTURE.map((offer) => (
          <Card key={offer.id} style={styles.card}>
            <View style={styles.offerHeader}>
              <Text style={styles.lenderName}>{offer.lender}</Text>
            </View>
            
            <View style={styles.amountContainer}>
              <Text style={styles.amountLabel}>Loan Amount</Text>
              <Text style={styles.amountValue}>₹{offer.amount.toLocaleString()}</Text>
            </View>

            <View style={styles.divider} />

            <View style={styles.detailsGrid}>
              <View style={styles.detailItem}>
                <Text style={styles.detailLabel}>Tenure</Text>
                <Text style={styles.detailValue}>{offer.tenure} Months</Text>
              </View>
              <View style={styles.detailItem}>
                <Text style={styles.detailLabel}>Interest</Text>
                <Text style={styles.detailValue}>{offer.interest}</Text>
              </View>
              <View style={styles.detailItem}>
                <Text style={styles.detailLabel}>EMI</Text>
                <Text style={styles.detailValue}>₹{offer.emi.toLocaleString()}</Text>
              </View>
            </View>

            <Button
              title="View Offer Details"
              onPress={() => router.push(`/({app})/loans/offer/${offer.id}` as any)}
              style={styles.viewButton}
            />
          </Card>
        ))}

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
    padding: spacing.lg,
    marginBottom: spacing.lg,
  },
  offerHeader: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    marginBottom: spacing.sm,
  },
  lenderName: {
    ...typography.labelSmall,
    color: colors.textSecondary,
  },
  amountContainer: {
    marginBottom: spacing.md,
  },
  amountLabel: {
    ...typography.body,
    color: colors.textSecondary,
    marginBottom: 4,
  },
  amountValue: {
    ...typography.displaySmall,
    color: colors.textPrimary,
  },
  divider: {
    height: 1,
    backgroundColor: colors.border,
    marginBottom: spacing.md,
  },
  detailsGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: spacing.lg,
  },
  detailItem: {
    flex: 1,
  },
  detailLabel: {
    ...typography.labelSmall,
    color: colors.textSecondary,
    marginBottom: 2,
  },
  detailValue: {
    ...typography.bodyLarge,
    color: colors.textPrimary,
    fontWeight: '500',
  },
  viewButton: {
    marginTop: spacing.sm,
  },
});
