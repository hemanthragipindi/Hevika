import { api } from './client';
import { UserEmploymentCreate, UserEmploymentResponse } from '../types/users';

export const usersApi = {
  getEmployments: async (): Promise<UserEmploymentResponse[]> => {
    const response = await api.get('/users/me/employments');
    return response.data;
  },

  addEmployment: async (data: UserEmploymentCreate): Promise<UserEmploymentResponse> => {
    const response = await api.post('/users/me/employments', data);
    return response.data;
  },

  updateEmployment: async (id: string, data: Partial<UserEmploymentCreate>): Promise<UserEmploymentResponse> => {
    const response = await api.put(`/users/me/employments/${id}`, data);
    return response.data;
  },
};
