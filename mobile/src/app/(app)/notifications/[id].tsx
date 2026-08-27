import React from 'react';
import { View, Text, StyleSheet, ScrollView } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { colors } from '@/theme/colors';
import { spacing } from '@/theme/spacing';
import { typography } from '@/theme/typography';

const NOTIF_DETAIL_FIXTURE = {
  id: 'notif_1',
  title: 'Payment Successful',
  message: 'Your EMI payment of ₹8,791 was successful. The amount has been credited against your loan L-4512.',
  time: '2 hours ago',
  type: 'success',
  date: '27 Aug 2026',
};

export default function NotificationDetailsScreen() {
  const { id } = useLocalSearchParams();

  return (
    <SafeAreaView style={styles.safe} edges={['bottom']}>
      <ScrollView style={styles.scroll} contentContainerStyle={styles.content}>
        
        <View style={styles.header}>
          <View style={styles.iconCircle}>
            <Ionicons name="notifications-outline" size={32} color={colors.primary} />
          </View>
          <Text style={styles.title}>{NOTIF_DETAIL_FIXTURE.title}</Text>
          <Text style={styles.time}>{NOTIF_DETAIL_FIXTURE.date} • {NOTIF_DETAIL_FIXTURE.time}</Text>
        </View>

        <Card style={styles.card}>
          <Text style={styles.message}>{NOTIF_DETAIL_FIXTURE.message}</Text>
        </Card>

        {NOTIF_DETAIL_FIXTURE.type === 'warning' && (
          <Button
            title="Take Action"
            style={styles.actionButton}
          />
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
  title: {
    ...typography.h2,
    color: colors.textPrimary,
    marginBottom: spacing.xs,
    textAlign: 'center',
  },
  time: {
    ...typography.body,
    color: colors.textSecondary,
  },
  card: {
    padding: spacing.xl,
  },
  message: {
    ...typography.bodyLarge,
    color: colors.textPrimary,
    lineHeight: 26,
  },
  actionButton: {
    marginTop: spacing.xl,
  },
});
