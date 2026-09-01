import React from 'react';
import { View, Text, StyleSheet, ScrollView, RefreshControl } from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { Button } from '@/components/ui/Button';
import { colors } from '@/theme/colors';
import { spacing } from '@/theme/spacing';
import { typography } from '@/theme/typography';
import { useBorrowerJourney } from '@/hooks/useBorrowerJourney';

export default function KycOverviewScreen() {
  const router = useRouter();
  const { stage, journeyData, isLoading, queries } = useBorrowerJourney();
  const kycStatus = journeyData.profile?.kyc_status || 'NONE';

  const onRefresh = () => {
    queries.profile.refetch();
  };

  const getStatusContent = () => {
    switch (kycStatus) {
      case 'NONE':
      case 'IN_PROGRESS':
        return {
          icon: 'document-text-outline',
          color: colors.primary,
          title: 'Complete your KYC',
          desc: 'We need some details and documents to verify your identity before we can assign your credit limit.',
          button: 'Start KYC',
          action: () => router.push('/(app)/documents/personal-details')
        };
      case 'UNDER_REVIEW':
        return {
          icon: 'time-outline',
          color: colors.warning,
          title: 'Your KYC is under review',
          desc: 'Our admins are currently reviewing your submitted documents. We will notify you once it is approved.',
          button: null,
          action: null
        };
      case 'APPROVED':
        return {
          icon: 'checkmark-circle-outline',
          color: colors.success,
          title: 'KYC Approved',
          desc: 'Your identity has been verified. You can now access your credit limit.',
          button: 'View Credit',
          action: () => router.push('/(app)')
        };
      case 'REJECTED':
        return {
          icon: 'close-circle-outline',
          color: colors.danger,
          title: 'KYC Rejected',
          desc: 'Your KYC application was rejected. Please review and resubmit your documents.',
          button: 'Resubmit KYC',
          action: () => router.push('/(app)/documents/personal-details')
        };
      default:
        return {
          icon: 'document-text-outline',
          color: colors.primary,
          title: 'KYC Status',
          desc: 'Loading...',
          button: null,
          action: null
        };
    }
  };

  const content = getStatusContent();

  return (
    <SafeAreaView style={styles.safe} edges={['bottom']}>
      <ScrollView 
        style={styles.scroll} 
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl refreshing={isLoading} onRefresh={onRefresh} />
        }
      >
        <View style={styles.centerContainer}>
          <Ionicons name={content.icon as any} size={80} color={content.color} style={styles.icon} />
          <Text style={styles.title}>{content.title}</Text>
          <Text style={styles.subtitle}>{content.desc}</Text>
          
          {content.button && content.action && (
            <Button
              title={content.button}
              onPress={content.action}
              style={styles.actionButton}
            />
          )}
        </View>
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
    flexGrow: 1,
    padding: spacing.xl,
    justifyContent: 'center',
  },
  centerContainer: {
    alignItems: 'center',
    padding: spacing.xl,
    backgroundColor: colors.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.border,
  },
  icon: {
    marginBottom: spacing.xl,
  },
  title: {
    ...typography.h2,
    color: colors.textPrimary,
    marginBottom: spacing.sm,
    textAlign: 'center',
  },
  subtitle: {
    ...typography.body,
    color: colors.textSecondary,
    textAlign: 'center',
    marginBottom: spacing['2xl'],
    lineHeight: 24,
  },
  actionButton: {
    width: '100%',
  }
});
