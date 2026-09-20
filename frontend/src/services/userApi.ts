import { api } from './api';

export interface UserProfileUpdate {
  first_name?: string;
  middle_name?: string;
  last_name?: string;
  dob?: string;
  gender?: string;
}

export interface UserAddress {
  id?: string;
  address_type: string;
  address_line1: string;
  address_line2?: string;
  city: string;
  state: string;
  postal_code: string;
  country?: string;
  is_current?: boolean;
}

export const userApi = {
  getProfile: async () => {
    const response = await api.get('/users/me/profile');
    return response.data;
  },

  updateProfile: async (data: UserProfileUpdate) => {
    const response = await api.put('/users/me/profile', data);
    return response.data;
  },

  getAddresses: async () => {
    const response = await api.get('/users/me/addresses');
    return response.data;
  },

  addAddress: async (data: UserAddress) => {
    const response = await api.post('/users/me/addresses', data);
    return response.data;
  },

  updateAddress: async (id: string, data: Partial<UserAddress>) => {
    const response = await api.put(`/users/me/addresses/${id}`, data);
    return response.data;
  },
  
  getBankAccounts: async () => {
    const response = await api.get('/users/me/bank-accounts');
    return response.data;
  },
  
  addBankAccount: async (data: any) => {
    const response = await api.post('/users/me/bank-accounts', data);
    return response.data;
  },
};
