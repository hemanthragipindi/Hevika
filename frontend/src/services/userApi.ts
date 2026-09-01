import { api } from './api';

export interface UserProfileUpdate {
  first_name?: string;
  middle_name?: string;
  last_name?: string;
  dob?: string;
  gender?: string;
}

export const userApi = {
  updateProfile: async (data: UserProfileUpdate) => {
    const response = await api.put('/users/me/profile', data);
    return response.data;
  },
};
