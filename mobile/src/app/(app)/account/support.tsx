import React from 'react';
import { View, Text, StyleSheet, ScrollView, TextInput, Pressable } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { colors } from '@/theme/colors';
import { spacing } from '@/theme/spacing';
import { typography } from '@/theme/typography';

const POPULAR_TOPICS = [
  'Loan application',
  'EMI payments',
  'Wallet',
  'Documents',
  'Account',
  'Payments',
];

export default function SupportScreen() {
  return (
    <SafeAreaView style={styles.safe} edges={['bottom']}>
      <ScrollView style={styles.scroll} contentContainerStyle={styles.content}>
        
        <Text style={styles.headerTitle}>How can we help?</Text>
        
        <View style={styles.searchContainer}>
          <Ionicons name="search-outline" size={20} color={colors.textTertiary} style={styles.searchIcon} />
          <TextInput
            style={styles.searchInput}
            placeholder="Search for help..."
            placeholderTextColor={colors.textTertiary}
          />
        </View>

        <Text style={styles.sectionTitle}>Popular topics</Text>
        <Card style={styles.card}>
          {POPULAR_TOPICS.map((topic, index) => (
            <View key={topic}>
              <Pressable style={styles.topicRow}>
                <Text style={styles.topicText}>• {topic}</Text>
                <Ionicons name="chevron-forward" size={20} color={colors.textTertiary} />
              </Pressable>
              {index < POPULAR_TOPICS.length - 1 && <View style={styles.divider} />}
            </View>
          ))}
        </Card>

        <Text style={styles.sectionTitle}>Contact Us</Text>
        <Card style={styles.contactCard}>
          <View style={styles.contactRow}>
            <View style={styles.iconCircle}>
              <Ionicons name="call-outline" size={24} color={colors.primary} />
            </View>
            <View style={styles.contactInfo}>
              <Text style={styles.contactTitle}>Call us</Text>
              <Text style={styles.contactDetail}>1800-123-4567</Text>
            </View>
          </View>
          <View style={[styles.divider, styles.contactDivider]} />
          <View style={styles.contactRow}>
            <View style={styles.iconCircle}>
              <Ionicons name="mail-outline" size={24} color={colors.primary} />
            </View>
            <View style={styles.contactInfo}>
              <Text style={styles.contactTitle}>Email us</Text>
              <Text style={styles.contactDetail}>support@hevikafunds.in</Text>
            </View>
          </View>
        </Card>

        <Button title="Chat with Us" style={styles.chatButton} />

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
  headerTitle: {
    ...typography.h2,
    color: colors.textPrimary,
    marginBottom: spacing.lg,
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: spacing.sm,
    paddingHorizontal: spacing.md,
    height: 48,
    marginBottom: spacing.xl,
    borderWidth: 1,
    borderColor: colors.border,
  },
  searchIcon: {
    marginRight: spacing.sm,
  },
  searchInput: {
    flex: 1,
    ...typography.body,
    color: colors.textPrimary,
  },
  sectionTitle: {
    ...typography.h3,
    color: colors.textPrimary,
    marginBottom: spacing.md,
  },
  card: {
    padding: 0,
    marginBottom: spacing.xl,
  },
  topicRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: spacing.lg,
  },
  topicText: {
    ...typography.bodyLarge,
    color: colors.textPrimary,
  },
  divider: {
    height: 1,
    backgroundColor: colors.border,
    marginLeft: spacing.lg,
  },
  contactCard: {
    padding: spacing.lg,
  },
  contactRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  iconCircle: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: 'rgba(37, 99, 235, 0.1)', // primary color with opacity
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
  },
  contactInfo: {
    flex: 1,
  },
  contactTitle: {
    ...typography.body,
    color: colors.textSecondary,
    marginBottom: 4,
  },
  contactDetail: {
    ...typography.bodyLarge,
    color: colors.textPrimary,
    fontWeight: '500',
  },
  contactDivider: {
    marginVertical: spacing.lg,
    marginLeft: 0,
  },
  chatButton: {
    marginTop: spacing.xl,
  },
});
