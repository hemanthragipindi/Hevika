import React from 'react';
import { View, Text, StyleSheet, ScrollView, Pressable } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useAuthStore } from '@/store/authStore';
import { Card } from '@/components/ui/Card';
import { colors } from '@/theme/colors';
import { spacing } from '@/theme/spacing';
import { typography } from '@/theme/typography';

interface NavItemProps {
  icon: keyof typeof Ionicons.glyphMap;
  title: string;
  onPress: () => void;
  destructive?: boolean;
}

function NavItem({ icon, title, onPress, destructive }: NavItemProps) {
  return (
    <Pressable
      style={({ pressed }) => [styles.navItem, pressed && styles.pressed]}
      onPress={onPress}
    >
      <View style={styles.navLeft}>
        <Ionicons
          name={icon}
          size={24}
          color={destructive ? colors.error : colors.textSecondary}
        />
        <Text style={[styles.navText, destructive && styles.navTextDestructive]}>
          {title}
        </Text>
      </View>
      <Ionicons
        name="chevron-forward"
        size={20}
        color={colors.textTertiary}
      />
    </Pressable>
  );
}

export default function AccountScreen() {
  const router = useRouter();
  const user = useAuthStore((s) => s.user);

  const displayName = user?.email || 'user@example.com';

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView style={styles.scroll} contentContainerStyle={styles.content}>
        <View style={styles.header}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>
              {displayName.charAt(0).toUpperCase()}
            </Text>
          </View>
          <Text style={styles.email}>{displayName}</Text>
          <View style={styles.badge}>
            <Text style={styles.badgeText}>{user?.user_type || 'USER'}</Text>
          </View>
        </View>

        <Card style={styles.card}>
          <NavItem
            icon="person-outline"
            title="Profile"
            onPress={() => router.push('/(app)/account/profile')}
          />
          <View style={styles.divider} />
          <NavItem
            icon="shield-checkmark-outline"
            title="Complete KYC"
            onPress={() => router.push('/(app)/kyc/documents')}
          />
          <View style={styles.divider} />
          <NavItem
            icon="document-text-outline"
            title="My Documents"
            onPress={() => router.push('/(app)/documents')}
          />
          <View style={styles.divider} />
          <NavItem
            icon="notifications-outline"
            title="Notifications"
            onPress={() => router.push('/(app)/notifications')}
          />
        </Card>

        <Card style={[styles.card, styles.marginTop]}>
          <NavItem
            icon="settings-outline"
            title="Settings"
            onPress={() => router.push('/(app)/account/settings')}
          />
          <View style={styles.divider} />
          <NavItem
            icon="help-circle-outline"
            title="Help & Support"
            onPress={() => router.push('/(app)/account/support')}
          />
          <View style={styles.divider} />
          <NavItem
            icon="document-lock-outline"
            title="Terms of Service"
            onPress={() => {}}
          />
          <View style={styles.divider} />
          <NavItem
            icon="shield-checkmark-outline"
            title="Privacy Policy"
            onPress={() => {}}
          />
        </Card>

        <Card style={[styles.card, styles.marginTop]}>
          <NavItem
            icon="log-out-outline"
            title="Logout"
            destructive
            onPress={() => {
              // Handle logout (in Phase 3 or here if it uses AuthStore)
              useAuthStore.getState().logout();
            }}
          />
        </Card>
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
    alignItems: 'center',
    marginBottom: spacing['2xl'],
    marginTop: spacing.xl,
  },
  avatar: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: colors.surfaceElevated,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.md,
    borderWidth: 2,
    borderColor: colors.border,
  },
  avatarText: {
    ...typography.displayMedium,
    color: colors.primary,
  },
  email: {
    ...typography.h2,
    color: colors.textPrimary,
    marginBottom: spacing.xs,
  },
  badge: {
    backgroundColor: colors.surfaceElevated,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: spacing.full,
    borderWidth: 1,
    borderColor: colors.border,
  },
  badgeText: {
    ...typography.labelSmall,
    color: colors.primary,
  },
  card: {
    padding: 0,
    overflow: 'hidden',
  },
  marginTop: {
    marginTop: spacing.xl,
  },
  navItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: spacing.lg,
    backgroundColor: colors.surface,
  },
  pressed: {
    backgroundColor: colors.surfaceElevated,
  },
  navLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  navText: {
    ...typography.bodyLarge,
    color: colors.textPrimary,
    marginLeft: spacing.md,
  },
  navTextDestructive: {
    color: colors.error,
  },
  divider: {
    height: 1,
    backgroundColor: colors.border,
    marginLeft: 56, // Align with text
  },
});
