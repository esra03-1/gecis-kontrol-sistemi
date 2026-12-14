import { NAV_ITEMS } from '../../routes/navigation.js';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth.js';

const LoadingScreen = () => (
  <div className="flex min-h-screen items-center justify-center bg-slate-100 text-sm font-medium text-slate-500">
    Oturum doğrulanıyor...
  </div>
);

export const ProtectedRoute = () => {
  const { loading, user } = useAuth();
  const location = useLocation();

  if (loading) return <LoadingScreen />;
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  return <Outlet />;
};

export const PermissionRoute = ({ anyOf }) => {
  const { hasAnyPermission, logout } = useAuth();
  if (!hasAnyPermission(anyOf)) {
    const first = NAV_ITEMS.find(item => hasAnyPermission(item.permissions));
    if (first) return <Navigate to={first.path} replace />;
    if (hasAnyPermission(['Kullanıcı ekleme'])) return <Navigate to="/sakin-ekle" replace />;
    return <section className="mx-auto max-w-lg p-8 text-center" role="alert">
      <h2 className="text-xl font-bold">Erişim izni gerekli</h2>
      <p className="my-4">Sayfaları görüntülemek için yöneticinizden yetki isteyin.</p>
      <button className="rounded-xl bg-blue-600 px-5 py-3 text-white" onClick={logout}>Çıkış yap</button>
    </section>;
  }
  return <Outlet />;
};
