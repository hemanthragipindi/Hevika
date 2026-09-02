import { Navigate, useLocation } from 'react-router-dom';
import { useAuthStore } from '../../store/authStore';

export const RequireKycInitiated = ({ children }: { children: React.ReactNode }) => {
  const { user } = useAuthStore();
  const location = useLocation();

  // If we're already on the KYC page, don't redirect (prevent infinite loop)
  if (location.pathname === '/kyc') {
    return <>{children}</>;
  }

  // Disabled global KYC redirect per PRD.
  // The dashboard will now handle showing the KYC status and prompts.
  return <>{children}</>;
};
