import { api } from './api';

export interface UserProfileUpdate {
  first_name?: string;
  middle_name?: string;
  last_name?: string;
  dob?: string;
  gender?: string;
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
  
  getBankAccounts: async () => {
    const response = await api.get('/users/me/bank-accounts');
    return response.data;
  },
  
  addBankAccount: async (data: any) => {
    const response = await api.post('/users/me/bank-accounts', data);
    return response.data;
  },
};
