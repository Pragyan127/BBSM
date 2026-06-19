import React, { lazy, Suspense } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext.jsx';
import { StoreProvider } from './context/StoreContext.jsx';
import { CartProvider } from './context/CartContext.jsx';

const LoginPage      = lazy(() => import('./pages/LoginPage.jsx'));
const RegisterPage   = lazy(() => import('./pages/RegisterPage.jsx'));
const StorefrontPage = lazy(() => import('./pages/StorefrontPage.jsx'));
const StoresMapPage   = lazy(() => import('./pages/StoresMapPage.jsx'));
const CartPage        = lazy(() => import('./pages/CartPage.jsx'));
const OrdersPage      = lazy(() => import('./pages/OrdersPage.jsx'));
const POSPage         = lazy(() => import('./pages/POSPage.jsx'));
const SearchPage      = lazy(() => import('./pages/SearchPage.jsx'));
const ProfilePage     = lazy(() => import('./pages/ProfilePage.jsx'));
const ProductDetailPage = lazy(() => import('./pages/ProductDetailPage.jsx'));
const PaymentPage       = lazy(() => import('./pages/PaymentPage.jsx'));
const InventoryPage     = lazy(() => import('./pages/manager/InventoryPage.jsx'));
const DashboardPage     = lazy(() => import('./pages/manager/DashboardPage.jsx'));
const MovementsPage     = lazy(() => import('./pages/manager/MovementsPage.jsx'));
const ManagerOrdersPage = lazy(() => import('./pages/manager/OrdersPage.jsx'));
const EmployeesPage        = lazy(() => import('./pages/admin/EmployeesPage.jsx'));
const ForgotPasswordPage   = lazy(() => import('./pages/ForgotPasswordPage.jsx'));
const ResetPasswordPage    = lazy(() => import('./pages/ResetPasswordPage.jsx'));
const ManagerProductsPage  = lazy(() => import('./pages/manager/ProductsPage.jsx'));

// Staff users hitting "/" get redirected to their portal
function StaffRedirect({ children }) {
  const { user, loading } = useAuth();
  if (loading) return <div className="flex h-screen items-center justify-center">Loading…</div>;
  if (user?.role === 'admin')   return <Navigate to="/admin/employees" replace />;
  if (user?.role === 'manager') return <Navigate to="/manager" replace />;
  if (user?.role === 'cashier') return <Navigate to="/pos" replace />;
  return children;
}

function RequireAuth({ children, roles }) {
  const { user, loading } = useAuth();
  if (loading) { return <div className="flex h-screen items-center justify-center">Loading…</div>; }
  if (!user) { return <Navigate to="/login" replace />; }
  if (roles && !roles.includes(user.role)) { return <Navigate to="/" replace />; }
  return children;
}

const Spinner = () => (
  <div className="flex h-screen items-center justify-center text-gray-400">Loading…</div>
);

function AppRoutes() {
  return (
    <Suspense fallback={<Spinner />}>
      <Routes>
        <Route path="/"         element={<StaffRedirect><StorefrontPage /></StaffRedirect>} />
        <Route path="/login"            element={<LoginPage />} />
        <Route path="/register"         element={<RegisterPage />} />
        <Route path="/forgot-password"  element={<ForgotPasswordPage />} />
        <Route path="/reset-password"   element={<ResetPasswordPage />} />
        <Route path="/search"          element={<SearchPage />} />
        <Route path="/product/:id"    element={<ProductDetailPage />} />
        <Route path="/payment/esewa"   element={<RequireAuth><PaymentPage gateway="esewa" /></RequireAuth>} />
        <Route path="/payment/khalti"  element={<RequireAuth><PaymentPage gateway="khalti" /></RequireAuth>} />
        <Route path="/payment/fonepay" element={<RequireAuth><PaymentPage gateway="fonepay" /></RequireAuth>} />
        <Route path="/payment/success" element={<RequireAuth><PaymentPage gateway="esewa" /></RequireAuth>} />
        <Route path="/payment/failure" element={<PaymentPage gateway="failure" />} />
        <Route path="/cart"     element={<RequireAuth roles={['customer', 'cashier', 'manager', 'admin']}><CartPage /></RequireAuth>} />
        <Route path="/orders"   element={<RequireAuth><OrdersPage /></RequireAuth>} />
        <Route path="/profile"  element={<RequireAuth><ProfilePage /></RequireAuth>} />
        <Route path="/pos"      element={<RequireAuth roles={['cashier', 'manager', 'admin']}><POSPage /></RequireAuth>} />
        <Route path="/stores"            element={<StoresMapPage />} />
        <Route path="/manager/inventory" element={<RequireAuth roles={['manager', 'admin']}><InventoryPage /></RequireAuth>} />
        <Route path="/manager/movements" element={<RequireAuth roles={['manager', 'admin']}><MovementsPage /></RequireAuth>} />
        <Route path="/manager/orders"    element={<RequireAuth roles={['manager', 'admin']}><ManagerOrdersPage /></RequireAuth>} />
        <Route path="/manager"           element={<RequireAuth roles={['manager', 'admin']}><DashboardPage /></RequireAuth>} />
        <Route path="/admin/employees"     element={<RequireAuth roles={['admin']}><EmployeesPage /></RequireAuth>} />
        <Route path="/manager/products"   element={<RequireAuth roles={['manager','admin']}><ManagerProductsPage /></RequireAuth>} />
        <Route path="*"                  element={<div className="flex h-screen items-center justify-center text-gray-500">404 — Page not found</div>} />
      </Routes>
    </Suspense>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <StoreProvider>
        <CartProvider>
          <AppRoutes />
        </CartProvider>
      </StoreProvider>
    </AuthProvider>
  );
}
