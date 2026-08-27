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

const MY_LOANS_FIXTURE = [
  {
    id: 'loan_1',
    title: 'Personal Loan',
    lender: 'HDFC Bank',
    amount: 100000,
    outstanding: 75000,
    emi: 8791,
    nextDueDate: '05 Sep 2026',
    status: 'Active',
  }
];

export default function MyLoansScreen() {
  const router = useRouter();

  return (
    <SafeAreaView style={styles.safe} edges={['bottom']}>
      <ScrollView style={styles.scroll} contentContainerStyle={styles.content}>
        
        <View style={styles.header}>
          <Text style={styles.title}>My Loans</Text>
          <Text style={styles.subtitle}>Manage your active and past loans.</Text>
        </View>

        {MY_LOANS_FIXTURE.length > 0 ? (
          MY_LOANS_FIXTURE.map((loan) => (
            <Pressable 
              key={loan.id} 
              onPress={() => router.push('/(app)/loans/repayment')}
            >
              {({ pressed }) => (
                <Card style={[styles.card, pressed && styles.cardPressed]}>
                  <View style={styles.cardHeader}>
                    <View style={styles.loanInfo}>
                      <Text style={styles.loanTitle}>{loan.title}</Text>
                      <Text style={styles.lenderName}>{loan.lender}</Text>
                    </View>
                    <View style={styles.statusBadge}>
                      <Text style={styles.statusText}>{loan.status}</Text>
                    </View>
                  </View>
                  
                  <View style={styles.divider} />

                  <View style={styles.detailsRow}>
                    <View style={styles.detailItem}>
                      <Text style={styles.detailLabel}>Outstanding</Text>
                      <Text style={styles.detailValue}>₹{loan.outstanding.toLocaleString()}</Text>
                    </View>
                    <View style={styles.detailItem}>
                      <Text style={styles.detailLabel}>Next EMI</Text>
                      <Text style={styles.detailValue}>₹{loan.emi.toLocaleString()}</Text>
                    </View>
                  </View>
                  
                  <View style={styles.dueDateContainer}>
                    <Ionicons name="calendar-outline" size={16} color={colors.textSecondary} />
                    <Text style={styles.dueDateText}>Due on {loan.nextDueDate}</Text>
                  </View>
                </Card>
              )}
            </Pressable>
          ))
        ) : (
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyText}>You don't have any active loans.</Text>
            <Button
              title="Explore Loan Products"
              onPress={() => router.push('/(app)/loans')}
            />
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
  cardPressed: {
    opacity: 0.9,
    transform: [{ scale: 0.99 }],
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: spacing.md,
  },
  loanInfo: {
    flex: 1,
  },
  loanTitle: {
    ...typography.h3,
    color: colors.textPrimary,
  },
  lenderName: {
    ...typography.labelSmall,
    color: colors.textSecondary,
    marginTop: 2,
  },
  statusBadge: {
    backgroundColor: 'rgba(34, 197, 94, 0.1)',
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
    borderRadius: spacing.sm,
  },
  statusText: {
    ...typography.labelSmall,
    color: colors.success,
  },
  divider: {
    height: 1,
    backgroundColor: colors.border,
    marginBottom: spacing.md,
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
  dueDateContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surfaceElevated,
    padding: spacing.sm,
    borderRadius: spacing.sm,
  },
  dueDateText: {
    ...typography.body,
    color: colors.textSecondary,
    marginLeft: spacing.xs,
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing['4xl'],
  },
  emptyText: {
    ...typography.bodyLarge,
    color: colors.textSecondary,
    marginBottom: spacing.xl,
  },
});
