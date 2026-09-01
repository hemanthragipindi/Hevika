import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, Alert } from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { colors } from '@/theme/colors';
import { spacing } from '@/theme/spacing';
import { typography } from '@/theme/typography';
import { api } from '@/api/client';
import { useBorrowerJourney } from '@/hooks/useBorrowerJourney';

export default function ReviewKycScreen() {
  const router = useRouter();
  const { journeyData, queries } = useBorrowerJourney();
  const [isSubmitting, setIsSubmitting] = useState(false);

  const profile = journeyData.profile;

  const handleSubmit = async () => {
    try {
      setIsSubmitting(true);
      await api.post('/kyc/submit');
      await queries.profile.refetch();
      
      Alert.alert(
        'KYC Submitted', 
        'Your documents are now under review. We will notify you once approved.',
        [{ text: 'OK', onPress: () => router.push('/(app)/documents') }]
      );
    } catch (error: any) {
      Alert.alert('Error', error.message || 'Failed to submit KYC application');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <SafeAreaView style={styles.safe} edges={['bottom']}>
      <ScrollView style={styles.scroll} contentContainerStyle={styles.content}>
        
        <Text style={styles.title}>Review & Submit</Text>
        <Text style={styles.subtitle}>Step 3 of 3: Please review your details before submitting.</Text>
        
        <Card style={styles.card}>
          <View style={styles.cardHeader}>
            <Text style={styles.cardTitle}>Personal Details</Text>
            <Ionicons name="create-outline" size={20} color={colors.primary} onPress={() => router.back()} />
          </View>
          
          <View style={styles.row}>
            <Text style={styles.label}>Full Name</Text>
            <Text style={styles.value}>{profile?.full_name || 'Not provided'}</Text>
          </View>
          
          <View style={styles.row}>
            <Text style={styles.label}>Phone Number</Text>
            <Text style={styles.value}>{profile?.phone_number || 'Not provided'}</Text>
          </View>
          
          <View style={styles.row}>
            <Text style={styles.label}>Address</Text>
            <Text style={styles.value}>{profile?.address || 'Not provided'}</Text>
          </View>
        </Card>

        <Card style={styles.card}>
          <View style={styles.cardHeader}>
            <Text style={styles.cardTitle}>Uploaded Documents</Text>
            <Ionicons name="document-text-outline" size={20} color={colors.primary} />
          </View>
          <Text style={styles.value}>Documents have been securely uploaded.</Text>
        </Card>

        <View style={styles.disclaimer}>
          <Ionicons name="shield-checkmark-outline" size={24} color={colors.success} />
          <Text style={styles.disclaimerText}>
            By submitting, you agree that all provided information is accurate and you consent to our verification process.
          </Text>
        </View>

        <Button
          title="Submit KYC Application"
          onPress={handleSubmit}
          loading={isSubmitting}
        />
        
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
    padding: spacing.xl,
  },
  title: {
    ...typography.h2,
    color: colors.textPrimary,
    marginBottom: spacing.xs,
  },
  subtitle: {
    ...typography.body,
    color: colors.textSecondary,
    marginBottom: spacing.xl,
  },
  card: {
    marginBottom: spacing.lg,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    paddingBottom: spacing.sm,
  },
  cardTitle: {
    ...typography.h3,
    color: colors.textPrimary,
  },
  row: {
    marginBottom: spacing.sm,
  },
  label: {
    ...typography.labelSmall,
    color: colors.textSecondary,
  },
  value: {
    ...typography.body,
    color: colors.textPrimary,
  },
  disclaimer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(34, 197, 94, 0.1)',
    padding: spacing.lg,
    borderRadius: spacing.md,
    marginBottom: spacing.xl,
  },
  disclaimerText: {
    ...typography.labelSmall,
    color: colors.textSecondary,
    marginLeft: spacing.md,
    flex: 1,
  }
});
