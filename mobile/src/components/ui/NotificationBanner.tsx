import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, Animated, TouchableOpacity } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useNotificationStore } from '@/store/notificationStore';
import { colors } from '@/theme/colors';
import { typography } from '@/theme/typography';
import { spacing } from '@/theme/spacing';

export function NotificationBanner() {
  const insets = useSafeAreaInsets();
  const { notifications, markAsRead } = useNotificationStore();
  const [currentNotif, setCurrentNotif] = useState<any>(null);
  
  const translateY = new Animated.Value(-150);

  useEffect(() => {
    const unread = notifications.filter(n => !n.read);
    if (unread.length > 0 && !currentNotif) {
      // Show the most recent unread
      const latest = unread[0];
      setCurrentNotif(latest);
      
      Animated.spring(translateY, {
        toValue: insets.top > 0 ? insets.top : 20,
        useNativeDriver: true,
        bounciness: 4,
      }).start();

      // Auto hide after 4s
      setTimeout(() => {
        hideBanner(latest.id);
      }, 4000);
    }
  }, [notifications, currentNotif]);

  const hideBanner = (id: string) => {
    Animated.timing(translateY, {
      toValue: -150,
      duration: 300,
      useNativeDriver: true,
    }).start(() => {
      markAsRead(id);
      setCurrentNotif(null);
    });
  };

  if (!currentNotif) return null;

  return (
    <Animated.View style={[styles.container, { transform: [{ translateY }] }]}>
      <TouchableOpacity 
        style={styles.banner} 
        activeOpacity={0.9}
        onPress={() => hideBanner(currentNotif.id)}
      >
        <View style={styles.iconContainer}>
          <Ionicons name="notifications-outline" size={24} color="#fff" />
        </View>
        <View style={styles.content}>
          <Text style={styles.title} numberOfLines={1}>{currentNotif.title}</Text>
          <Text style={styles.message} numberOfLines={2}>{currentNotif.message}</Text>
        </View>
      </TouchableOpacity>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    top: 0,
    left: spacing.lg,
    right: spacing.lg,
    zIndex: 9999,
  },
  banner: {
    flexDirection: 'row',
    backgroundColor: colors.surface,
    borderRadius: spacing.md,
    padding: spacing.md,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
    elevation: 8,
    borderWidth: 1,
    borderColor: colors.border,
  },
  iconContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
  },
  content: {
    flex: 1,
    justifyContent: 'center',
  },
  title: {
    ...typography.bodyLarge,
    color: colors.textPrimary,
    fontWeight: '600',
    marginBottom: 2,
  },
  message: {
    ...typography.body,
    color: colors.textSecondary,
    fontSize: 13,
  },
});
