import React from 'react';
import { View, Text, StyleSheet, ScrollView, ActivityIndicator } from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { colors } from '@/theme/colors';
import { spacing } from '@/theme/spacing';
import { typography } from '@/theme/typography';
import { useLoanProducts } from '@/hooks/useLoans';
import { LoanProductResponse } from '@/types/loans';

export default function LoansIndexScreen() {
  const router = useRouter();
  const { data: loanProducts, isLoading, error } = useLoanProducts();

  const getIconForCategory = (category: string) => {
    switch (category) {
      case 'PERSONAL': return 'cash-outline';
      case 'BUSINESS': return 'briefcase-outline';
      case 'EDUCATION': return 'school-outline';
      default: return 'cash-outline';
    }
  };

  return (
    <SafeAreaView style={styles.safe} edges={['bottom']}>
      <ScrollView style={styles.scroll} contentContainerStyle={styles.content}>
        
        <View style={styles.header}>
          <Text style={styles.title}>Available Loan Products</Text>
          <Text style={styles.subtitle}>Choose a loan that fits your needs.</Text>
        </View>

        {isLoading ? (
          <ActivityIndicator size="large" color={colors.primary} style={{ marginTop: spacing.xl }} />
        ) : error ? (
          <Text style={{ color: colors.error, textAlign: 'center', marginTop: spacing.xl }}>
            Failed to load loan products.
          </Text>
        ) : loanProducts && loanProducts.length > 0 ? (
          loanProducts.map((product: LoanProductResponse) => (
            <Card key={product.id} style={styles.card}>
              <View style={styles.cardHeader}>
                <View style={styles.iconCircle}>
                  <Ionicons name={getIconForCategory(product.category)} size={24} color={colors.primary} />
                </View>
                <Text style={styles.cardTitle}>{product.name}</Text>
              </View>
              
              <View style={styles.detailsRow}>
                <View style={styles.detailItem}>
                  <Text style={styles.detailLabel}>Loan Amount</Text>
                  <Text style={styles.detailValue}>
                    ₹{product.min_amount} - ₹{product.max_amount}
                  </Text>
                </View>
              </View>
              
              <View style={styles.detailsRow}>
                <View style={styles.detailItem}>
                  <Text style={styles.detailLabel}>Tenure</Text>
                  <Text style={styles.detailValue}>
                    {product.min_tenure} - {product.max_tenure} months
                  </Text>
                </View>
              </View>

              <Button
                title="Check Eligibility"
                onPress={() => router.push(`/(app)/loans/eligibility?productId=${product.id}`)}
                style={styles.applyButton}
              />
            </Card>
          ))
        ) : (
          <Text style={{ color: colors.textSecondary, textAlign: 'center', marginTop: spacing.xl }}>
            No loan products available at the moment.
          </Text>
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
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.lg,
  },
  iconCircle: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: 'rgba(37, 99, 235, 0.1)',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
  },
  cardTitle: {
    ...typography.h3,
    color: colors.textPrimary,
  },
  detailsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: spacing.md,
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
  applyButton: {
    marginTop: spacing.sm,
  },
});
