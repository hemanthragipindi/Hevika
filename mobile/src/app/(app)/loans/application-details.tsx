import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, ActivityIndicator, Alert } from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { colors } from '@/theme/colors';
import { spacing } from '@/theme/spacing';
import { typography } from '@/theme/typography';
import { useApplication, useSubmitApplication } from '@/hooks/useLoans';

export default function ApplicationDetailsScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const applicationId = params.applicationId as string;

  const { data: application, isLoading, error } = useApplication(applicationId);
  const submitMutation = useSubmitApplication();

  // Track eligibility failure: backend keeps status as DRAFT when eligibility fails.
  // We detect this when the submit mutation response status is still DRAFT.
  const [eligibilityFailed, setEligibilityFailed] = useState(false);

  const handleSubmit = async () => {
    try {
      const result = await submitMutation.mutateAsync(applicationId);
      // If eligibility passed, status will be SUBMITTED; otherwise it stays DRAFT.
      if (result.status === 'DRAFT') {
        setEligibilityFailed(true);
      } else {
        setEligibilityFailed(false);
      }
    } catch (err: any) {
      Alert.alert('Submission Failed', err?.message || 'Could not submit application. Please try again.');
    }
  };

  if (isLoading) {
    return (
      <SafeAreaView style={styles.safe}>
        <View style={styles.centered}>
          <ActivityIndicator size="large" color={colors.primary} />
          <Text style={{ marginTop: spacing.md, color: colors.textSecondary }}>Loading application...</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (error || !application) {
    return (
      <SafeAreaView style={styles.safe}>
        <View style={styles.centered}>
          <Text style={{ color: colors.error }}>Failed to load application.</Text>
        </View>
      </SafeAreaView>
    );
  }

  const { status } = application;
  const isDraft = status === 'DRAFT' && !eligibilityFailed;
  const isSubmitted = status === 'SUBMITTED';
  const isWithdrawn = status === 'WITHDRAWN';

  const renderHeader = () => {
    if (eligibilityFailed) {
      return (
        <View style={styles.header}>
          <View style={styles.iconCircleError}>
            <Ionicons name="close-circle-outline" size={32} color={colors.error} />
          </View>
          <Text style={styles.title}>Not Eligible</Text>
          <Text style={styles.subtitle}>
            Your profile doesn't meet the eligibility criteria for this product right now.
            You may update your profile and try again.
          </Text>
        </View>
      );
    }
    if (isDraft) {
      return (
        <View style={styles.header}>
          <View style={styles.iconCircle}>
            <Ionicons name="document-text-outline" size={32} color={colors.primary} />
          </View>
          <Text style={styles.title}>Draft Application</Text>
          <Text style={styles.subtitle}>Review your details before submitting.</Text>
        </View>
      );
    }
    if (isSubmitted) {
      return (
        <View style={styles.header}>
          <View style={styles.iconCircleSuccess}>
            <Ionicons name="checkmark-circle-outline" size={32} color={colors.success} />
          </View>
          <Text style={styles.title}>Application Submitted</Text>
          <Text style={styles.subtitle}>
            Your application is with lenders. You'll be notified when offers are available.
          </Text>
        </View>
      );
    }
    if (isWithdrawn) {
      return (
        <View style={styles.header}>
          <View style={styles.iconCircleError}>
            <Ionicons name="remove-circle-outline" size={32} color={colors.error} />
          </View>
          <Text style={styles.title}>Application Withdrawn</Text>
          <Text style={styles.subtitle}>This application has been withdrawn.</Text>
        </View>
      );
    }
    return null;
  };

  return (
    <SafeAreaView style={styles.safe} edges={['bottom']}>
      <ScrollView style={styles.scroll} contentContainerStyle={styles.content}>
        
        {renderHeader()}

        <Card style={styles.card}>
          <View style={styles.row}>
            <Text style={styles.label}>Application ID</Text>
            <Text style={styles.value}>{application.application_number || application.id.split('-')[0]}</Text>
          </View>
          <View style={styles.divider} />
          <View style={styles.row}>
            <Text style={styles.label}>Requested Amount</Text>
            <Text style={styles.value}>₹{application.requested_amount.toLocaleString()}</Text>
          </View>
          <View style={styles.divider} />
          <View style={styles.row}>
            <Text style={styles.label}>Tenure</Text>
            <Text style={styles.value}>{application.requested_tenure} Months</Text>
          </View>
          <View style={styles.divider} />
          {application.submitted_at && (
            <>
              <View style={styles.row}>
                <Text style={styles.label}>Date Applied</Text>
                <Text style={styles.value}>{new Date(application.submitted_at).toLocaleDateString()}</Text>
              </View>
              <View style={styles.divider} />
            </>
          )}
          <View style={styles.row}>
            <Text style={styles.label}>Status</Text>
            <View style={styles.statusBadge}>
              <Text style={styles.statusText}>{application.status}</Text>
            </View>
          </View>
        </Card>

      </ScrollView>

      <View style={styles.footer}>
        {(isDraft && !eligibilityFailed) && (
          <Button
            title={submitMutation.isPending ? "Submitting..." : "Submit Application"}
            onPress={handleSubmit}
            disabled={submitMutation.isPending}
          />
        )}
        {eligibilityFailed && (
          <Button
            title="Return to Home"
            onPress={() => router.push('/(app)')}
          />
        )}
        {isSubmitted && (
          <Button
            title="View Lender Matches"
            onPress={() => router.push(`/(app)/loans/matches?applicationId=${applicationId}`)}
          />
        )}
        {isWithdrawn && (
          <Button
            title="Return to Home"
            onPress={() => router.push('/(app)')}
          />
        )}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: colors.background,
  },
  centered: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  scroll: {
    flex: 1,
  },
  content: {
    padding: spacing.lg,
  },
  header: {
    alignItems: 'center',
    marginBottom: spacing['2xl'],
    marginTop: spacing.xl,
  },
  iconCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: 'rgba(37, 99, 235, 0.1)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.lg,
  },
  iconCircleWarning: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: 'rgba(234, 179, 8, 0.1)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.lg,
  },
  iconCircleSuccess: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: 'rgba(34, 197, 94, 0.1)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.lg,
  },
  iconCircleError: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: 'rgba(239, 68, 68, 0.1)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.lg,
  },
  title: {
    ...typography.h2,
    color: colors.textPrimary,
    marginBottom: spacing.xs,
  },
  subtitle: {
    ...typography.body,
    color: colors.textSecondary,
    textAlign: 'center',
    paddingHorizontal: spacing.xl,
  },
  card: {
    padding: spacing.lg,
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
  statusBadge: {
    backgroundColor: 'rgba(37, 99, 235, 0.1)',
    paddingHorizontal: spacing.md,
    paddingVertical: 4,
    borderRadius: spacing.sm,
  },
  statusText: {
    ...typography.labelSmall,
    color: colors.primary,
  },
  footer: {
    padding: spacing.lg,
    paddingBottom: spacing.xl,
    backgroundColor: colors.surface,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
});
