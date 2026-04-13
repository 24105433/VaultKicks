import { Routes, Route } from 'react-router-dom';
import { CustomerLayout } from './layouts/CustomerLayout.jsx';
import { AdminLayout } from './layouts/AdminLayout.jsx';
import { CustomerAuthRoute, AdminRoute } from './routes/Guards.jsx';
import { ToastContainer } from './components/ui/Toast.jsx';

import { HomePage } from './pages/customer/HomePage.jsx';
import { CatalogPage } from './pages/customer/CatalogPage.jsx';
import { ProductDetailPage } from './pages/customer/ProductDetailPage.jsx';
import { CartPage } from './pages/customer/CartPage.jsx';
import { CheckoutPage } from './pages/customer/CheckoutPage.jsx';
import { PaymentPage } from './pages/customer/PaymentPage.jsx';
import { OrderConfirmationPage } from './pages/customer/OrderConfirmationPage.jsx';
import { OrderHistoryPage } from './pages/customer/OrderHistoryPage.jsx';
import { OrderDetailPage } from './pages/customer/OrderDetailPage.jsx';
import { ProfilePage } from './pages/customer/ProfilePage.jsx';
import { AddressBookPage } from './pages/customer/AddressBookPage.jsx';
import { SupportPage } from './pages/customer/SupportPage.jsx';
import { LoginPage } from './pages/auth/LoginPage.jsx';
import { RegisterPage } from './pages/auth/RegisterPage.jsx';

import { AdminDashboardPage } from './pages/admin/AdminDashboardPage.jsx';
import { AdminInventoryPage } from './pages/admin/AdminInventoryPage.jsx';
import { AdminProductFormPage } from './pages/admin/AdminProductFormPage.jsx';
import { AdminVerificationPage } from './pages/admin/AdminVerificationPage.jsx';
import { AdminOrdersPage } from './pages/admin/AdminOrdersPage.jsx';
import { AdminOrderDetailPage } from './pages/admin/AdminOrderDetailPage.jsx';
import { AdminShipmentPage } from './pages/admin/AdminShipmentPage.jsx';

export default function App() {
  return (
    <>
      <ToastContainer />
      <Routes>
        <Route path="/" element={<CustomerLayout />}>
          <Route index element={<HomePage />} />
          <Route path="catalog" element={<CatalogPage />} />
          <Route path="catalog/:productId" element={<ProductDetailPage />} />
          <Route path="cart" element={<CartPage />} />
          <Route
            path="checkout"
            element={
              <CustomerAuthRoute>
                <CheckoutPage />
              </CustomerAuthRoute>
            }
          />
          <Route
            path="checkout/payment"
            element={
              <CustomerAuthRoute>
                <PaymentPage />
              </CustomerAuthRoute>
            }
          />
          <Route
            path="checkout/confirmation/:orderId"
            element={
              <CustomerAuthRoute>
                <OrderConfirmationPage />
              </CustomerAuthRoute>
            }
          />
          <Route
            path="orders"
            element={
              <CustomerAuthRoute>
                <OrderHistoryPage />
              </CustomerAuthRoute>
            }
          />
          <Route
            path="orders/:orderId"
            element={
              <CustomerAuthRoute>
                <OrderDetailPage />
              </CustomerAuthRoute>
            }
          />
          <Route
            path="profile"
            element={
              <CustomerAuthRoute>
                <ProfilePage />
              </CustomerAuthRoute>
            }
          />
          <Route
            path="profile/addresses"
            element={
              <CustomerAuthRoute>
                <AddressBookPage />
              </CustomerAuthRoute>
            }
          />
          <Route
            path="support"
            element={
              <CustomerAuthRoute>
                <SupportPage />
              </CustomerAuthRoute>
            }
          />
          <Route path="login" element={<LoginPage />} />
          <Route path="register" element={<RegisterPage />} />
        </Route>

        <Route
          path="/admin"
          element={
            <AdminRoute>
              <AdminLayout />
            </AdminRoute>
          }
        >
          <Route index element={<AdminDashboardPage />} />
          <Route path="inventory" element={<AdminInventoryPage />} />
          <Route path="inventory/new" element={<AdminProductFormPage />} />
          <Route path="inventory/:productId/edit" element={<AdminProductFormPage />} />
          <Route path="verification" element={<AdminVerificationPage />} />
          <Route path="orders" element={<AdminOrdersPage />} />
          <Route path="orders/:orderId" element={<AdminOrderDetailPage />} />
          <Route path="orders/:orderId/shipment" element={<AdminShipmentPage />} />
        </Route>
      </Routes>
    </>
  );
}
