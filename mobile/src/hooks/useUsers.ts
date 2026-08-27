import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { usersApi } from '../api/users';
import { UserEmploymentCreate } from '../types/users';

export const EMPLOYMENTS_QUERY_KEY = ['employments'];

export function useEmployments() {
  return useQuery({
    queryKey: EMPLOYMENTS_QUERY_KEY,
    queryFn: () => usersApi.getEmployments(),
  });
}

/**
 * Intelligently saves employment data.
 * If there is an existing current employment record, it updates it via PUT.
 * Otherwise, it creates a new one via POST.
 */
export function useSaveEmployment() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async (data: UserEmploymentCreate) => {
      // Fetch existing employments
      const employments = await usersApi.getEmployments();
      const currentEmployment = employments.find(e => e.is_current);

      if (currentEmployment) {
        // Update existing
        return usersApi.updateEmployment(currentEmployment.id, data);
      } else {
        // Create new
        return usersApi.addEmployment(data);
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: EMPLOYMENTS_QUERY_KEY });
    },
  });
}
