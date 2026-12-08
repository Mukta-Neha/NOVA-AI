import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import BrandLogo from './BrandLogo';

const FullscreenLoader = () => (
  <div className="min-h-screen flex flex-col items-center justify-center gap-4 bg-white dark:bg-[#212121]">
    <BrandLogo size="lg" showText={false} />
    <div className="flex items-center gap-1.5">
      <span className="h-2 w-2 rounded-full bg-brand-500 animate-pulse-dot-1" />
      <span className="h-2 w-2 rounded-full bg-brand-500 animate-pulse-dot-2" />
      <span className="h-2 w-2 rounded-full bg-brand-500 animate-pulse-dot-3" />
    </div>
  </div>
);

export const ProtectedRoute = ({ children }) => {
  const { isAuthenticated, loading } = useAuth();

  if (loading) return <FullscreenLoader />;
  if (!isAuthenticated) return <Navigate to="/login" replace />;
  return children;
};

export const PublicOnlyRoute = ({ children }) => {
  const { isAuthenticated, loading } = useAuth();

  if (loading) return <FullscreenLoader />;
  if (isAuthenticated) return <Navigate to="/" replace />;
  return children;
};
