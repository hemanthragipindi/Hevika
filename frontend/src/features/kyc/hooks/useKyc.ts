import { useState, useEffect, useCallback } from 'react';
import { kycApi, KycRecordResponse, KycDocumentRequest } from '../services/kycApi';

export function useMyKyc() {
  const [data, setData] = useState<KycRecordResponse[] | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchKyc = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const response = await kycApi.getMyKyc();
      setData(response);
    } catch (err: any) {
      console.error(err);
      setError(err?.message || 'Failed to fetch KYC');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchKyc();
  }, [fetchKyc]);

  return { data, isLoading, error, refetch: fetchKyc };
}

export function useSubmitDocument() {
  const [isPending, setIsPending] = useState(false);

  const mutateAsync = async (requestData: KycDocumentRequest) => {
    setIsPending(true);
    try {
      return await kycApi.submitDocument(requestData);
    } finally {
      setIsPending(false);
    }
  };

  return { mutateAsync, isPending };
}

export function useSubmitKycPackage() {
  const [isPending, setIsPending] = useState(false);

  const mutateAsync = async () => {
    setIsPending(true);
    try {
      return await kycApi.submitKyc();
    } finally {
      setIsPending(false);
    }
  };

  return { mutateAsync, isPending };
}

export function useRemoveDocument() {
  const [isPending, setIsPending] = useState(false);

  const mutateAsync = async (kycType: string) => {
    setIsPending(true);
    try {
      return await kycApi.removeDocument(kycType);
    } finally {
      setIsPending(false);
    }
  };

  return { mutateAsync, isPending };
}
