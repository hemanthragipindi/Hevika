import { Navigate, useLocation } from 'react-router-dom';
import { useAuthStore } from '../../store/authStore';

export const RequireKycInitiated = ({ children }: { children: React.ReactNode }) => {
  const { user } = useAuthStore();
  const location = useLocation();

  // If we're already on the KYC page, don't redirect (prevent infinite loop)
  if (location.pathname === '/kyc') {
    return <>{children}</>;
  }

  if (user && user.user_type === 'BORROWER') {
    if (user.kyc_status === 'NONE' || user.kyc_status === 'REJECTED') {
      return <Navigate to="/kyc" replace />;
    }
  }

  return <>{children}</>;
};
