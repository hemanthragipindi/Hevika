import { useEffect } from 'react';
import { Slot } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useAuthStore } from '@/store/authStore';
import { usePaymentStore } from '@/store/paymentStore';
import { useAuthGate } from '@/hooks/useAuthGate';
import { useCurrentUser } from '@/hooks/useUser';

SplashScreen.preventAutoHideAsync();

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      staleTime: 30_000,
    },
  },
});

import { onlineManager } from '@tanstack/react-query';
import NetInfo from '@react-native-community/netinfo';

onlineManager.setEventListener((setOnline) => {
  return NetInfo.addEventListener((state) => {
    setOnline(!!state.isConnected);
  });
});

import { useNotifications } from '@/hooks/useNotifications';

function AuthGate() {
  useAuthGate();
  useCurrentUser();
  useNotifications();
  return <Slot />;
}

import { NotificationBanner } from '@/components/ui/NotificationBanner';
import { useNetInfo } from '@react-native-community/netinfo';
import { View, Text } from 'react-native';

function OfflineBanner() {
  const netInfo = useNetInfo();
  if (netInfo.isConnected === false) {
    return (
      <View style={{ backgroundColor: '#ef4444', padding: 8, alignItems: 'center' }}>
        <Text style={{ color: 'white', fontSize: 12, fontWeight: '600' }}>
          You are offline. Showing last known state. Unable to refresh.
        </Text>
      </View>
    );
  }
  return null;
}

export default function RootLayout() {
  const hydrate = useAuthStore((s) => s.hydrate);
  const isLoading = useAuthStore((s) => s.isLoading);
  const hydratePaymentStore = usePaymentStore((s) => s.hydrate);

  useEffect(() => {
    hydrate();
    hydratePaymentStore();
  }, [hydrate, hydratePaymentStore]);

  useEffect(() => {
    if (!isLoading) {
      SplashScreen.hideAsync();
    }
  }, [isLoading]);

  return (
    <QueryClientProvider client={queryClient}>
      <StatusBar style="light" />
      <AuthGate />
      <NotificationBanner />
      <OfflineBanner />
    </QueryClientProvider>
  );
}
