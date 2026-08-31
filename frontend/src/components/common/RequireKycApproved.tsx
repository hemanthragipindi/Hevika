import { Navigate } from 'react-router-dom';
import { useAuthStore } from '../../store/authStore';

export const RequireKycApproved = ({ children }: { children: React.ReactNode }) => {
  const { user } = useAuthStore();

  if (user && user.user_type === 'BORROWER') {
    if (user.kyc_status === 'NONE' || user.kyc_status === 'REJECTED') {
      return <Navigate to="/kyc" replace />;
    }
    if (user.kyc_status === 'PENDING') {
      // PENDING gets to see the dashboard but not this protected sub-route
      return <Navigate to="/dashboard" replace />;
    }
  }

  return <>{children}</>;
};
