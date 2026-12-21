
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";

import { CartProvider } from "./context/CartContext";

import Register from "./pages/Register";
import Login from "./pages/Login";
import VerifyEmail from "./pages/VerifyEmail";
import Products from "./pages/Products";
import ProductDetails from "./pages/ProductDetails";
import Cart from "./pages/Cart";
import Checkout from "./pages/Checkout";
import OrderConfirmation from "./pages/OrderConfirmation";
import FarmerDashboard from "./pages/FarmerDashboard";
import CustomerOrders from "./pages/CustomerOrders";
import ProtectedRoute from "./components/ProtectedRoute";
function App() {

    return (
        <CartProvider>

            <BrowserRouter>

                <Routes>

                    <Route
                        path="/"
                        element={<Navigate to="/register" replace />}
                    />

                    <Route
                        path="/register"
                        element={<Register />}
                    />

                    <Route
                        path="/login"
                        element={<Login />}
                    />

                    <Route
                        path="/verify-email"
                        element={<VerifyEmail />}
                    />

                    <Route
                        path="/products"
                        element={<ProtectedRoute role="CUSTOMER"><Products /></ProtectedRoute>}
                    />

                    <Route
                        path="/products/:productId"
                        element={<ProtectedRoute role="CUSTOMER"><ProductDetails /></ProtectedRoute>}
                    />

                    <Route
                        path="/cart"
                        element={<ProtectedRoute role="CUSTOMER"><Cart /></ProtectedRoute>}
                    />
                    <Route
                        path="/checkout"
                        element={<ProtectedRoute role="CUSTOMER"><Checkout /></ProtectedRoute>}
                    />
                    <Route
                        path="/order-confirmation"
                        element={<ProtectedRoute role="CUSTOMER"><OrderConfirmation /></ProtectedRoute>}
                    />
                    <Route path="/customer/dashboard" element={<ProtectedRoute role="CUSTOMER"><Products /></ProtectedRoute>} />
                    <Route path="/customer/orders" element={<ProtectedRoute role="CUSTOMER"><CustomerOrders /></ProtectedRoute>} />
                    <Route path="/farmer/dashboard" element={<ProtectedRoute role="FARMER"><FarmerDashboard /></ProtectedRoute>} />

                </Routes>

            </BrowserRouter>

        </CartProvider>
    );
}

export default App;
