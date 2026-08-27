import { create } from 'zustand';
import * as SecureStore from 'expo-secure-store';

export interface PendingPaymentIntent {
  accountId: string;
  amount: number;
  transactionReference: string;
  createdAt: string;
}

interface PaymentState {
  pendingIntents: Record<string, PendingPaymentIntent>;
  
  getIntent: (accountId: string) => PendingPaymentIntent | undefined;
  setIntent: (accountId: string, intent: PendingPaymentIntent) => Promise<void>;
  clearIntent: (accountId: string) => Promise<void>;
  hydrate: () => Promise<void>;
}

const PAYMENT_INTENTS_KEY = 'hevika_payment_intents';

export const usePaymentStore = create<PaymentState>((set, get) => ({
  pendingIntents: {},

  getIntent: (accountId: string) => get().pendingIntents[accountId],

  setIntent: async (accountId: string, intent: PendingPaymentIntent) => {
    const newIntents = { ...get().pendingIntents, [accountId]: intent };
    set({ pendingIntents: newIntents });
    await SecureStore.setItemAsync(PAYMENT_INTENTS_KEY, JSON.stringify(newIntents));
  },

  clearIntent: async (accountId: string) => {
    const newIntents = { ...get().pendingIntents };
    delete newIntents[accountId];
    set({ pendingIntents: newIntents });
    await SecureStore.setItemAsync(PAYMENT_INTENTS_KEY, JSON.stringify(newIntents));
  },

  hydrate: async () => {
    try {
      const stored = await SecureStore.getItemAsync(PAYMENT_INTENTS_KEY);
      if (stored) {
        set({ pendingIntents: JSON.parse(stored) });
      }
    } catch {
      // Ignore parse or access errors
    }
  },
}));
