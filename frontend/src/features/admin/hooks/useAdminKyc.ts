import { useState, useEffect, useCallback } from 'react';
import { adminApi, KycApplicationSummaryResponse, KycApplicationDetailResponse, AdminUserSummaryResponse } from '../../../services/adminApi';

export function useAllUsers() {
  const [data, setData] = useState<AdminUserSummaryResponse[] | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchUsers = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const response = await adminApi.getAllUsers();
      setData(response);
    } catch (err: any) {
      console.error(err);
      setError(err?.message || 'Failed to fetch users');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchUsers();
  }, [fetchUsers]);

  return { data, isLoading, error, refetch: fetchUsers };
}

export function usePendingApplications() {
  const [data, setData] = useState<KycApplicationSummaryResponse[] | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchApps = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const response = await adminApi.getPendingApplications();
      setData(response);
    } catch (err: any) {
      console.error(err);
      setError(err?.message || 'Failed to fetch pending applications');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchApps();
  }, [fetchApps]);

  return { data, isLoading, error, refetch: fetchApps };
}

export function useApplicationDetails(userId: string) {
  const [data, setData] = useState<KycApplicationDetailResponse | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchDetails = useCallback(async () => {
    if (!userId) return;
    setIsLoading(true);
    setError(null);
    try {
      const response = await adminApi.getApplicationDetails(userId);
      setData(response);
    } catch (err: any) {
      console.error(err);
      setError(err?.message || 'Failed to fetch application details');
    } finally {
      setIsLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    fetchDetails();
  }, [fetchDetails]);

  return { data, isLoading, error, refetch: fetchDetails };
}
