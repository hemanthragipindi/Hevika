import React from 'react';
import { View, Text, StyleSheet, ScrollView } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { Card } from '@/components/ui/Card';
import { colors } from '@/theme/colors';
import { spacing } from '@/theme/spacing';
import { typography } from '@/theme/typography';

export default function DocumentDetailsScreen() {
  const { id } = useLocalSearchParams();

  // Mocked details based on the id
  const isVerified = id !== 'doc_3';

  return (
    <SafeAreaView style={styles.safe} edges={['bottom']}>
      <ScrollView style={styles.scroll} contentContainerStyle={styles.content}>
        
        <View style={styles.header}>
          <View style={styles.iconCircle}>
            <Ionicons name="document-text-outline" size={48} color={colors.primary} />
          </View>
          <Text style={styles.title}>Document Details</Text>
        </View>

        <Card style={styles.card}>
          <View style={styles.row}>
            <Text style={styles.label}>Status</Text>
            <View style={[
              styles.statusBadge,
              isVerified ? styles.statusVerified : styles.statusPending
            ]}>
              <Text style={[
                styles.statusText,
                isVerified ? styles.textVerified : styles.textPending
              ]}>
                {isVerified ? 'Verified' : 'Pending Verification'}
              </Text>
            </View>
          </View>
          
          <View style={styles.divider} />
          
          <View style={styles.row}>
            <Text style={styles.label}>Document Type</Text>
            <Text style={styles.value}>Identity Proof</Text>
          </View>
          
          <View style={styles.divider} />
          
          <View style={styles.row}>
            <Text style={styles.label}>Uploaded On</Text>
            <Text style={styles.value}>10 Aug 2026</Text>
          </View>
        </Card>

        <View style={styles.imagePlaceholder}>
          <Ionicons name="image-outline" size={48} color={colors.textTertiary} />
          <Text style={styles.placeholderText}>Document Preview</Text>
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
    padding: spacing.lg,
  },
  header: {
    alignItems: 'center',
    marginBottom: spacing.xl,
    marginTop: spacing.md,
  },
  iconCircle: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: 'rgba(37, 99, 235, 0.1)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.md,
  },
  title: {
    ...typography.h2,
    color: colors.textPrimary,
  },
  card: {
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
  statusBadge: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
    borderRadius: spacing.sm,
  },
  statusVerified: {
    backgroundColor: 'rgba(34, 197, 94, 0.1)',
  },
  textVerified: {
    ...typography.labelSmall,
    color: colors.success,
  },
  statusPending: {
    backgroundColor: 'rgba(234, 179, 8, 0.1)',
  },
  textPending: {
    ...typography.labelSmall,
    color: colors.warning,
  },
  imagePlaceholder: {
    height: 300,
    backgroundColor: colors.surfaceElevated,
    borderRadius: spacing.md,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.border,
    borderStyle: 'dashed',
  },
  placeholderText: {
    ...typography.body,
    color: colors.textSecondary,
    marginTop: spacing.sm,
  },
});
