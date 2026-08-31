import { Navigate } from 'react-router-dom';
import { useAuthStore } from '../../store/authStore';

export const RequireBorrower = ({ children }: { children: React.ReactNode }) => {
  const { user } = useAuthStore();

  if (user && user.user_type !== 'BORROWER') {
    // Or redirect to a 'not-authorized' page
    return <Navigate to="/dashboard" replace />;
  }

  return <>{children}</>;
};
