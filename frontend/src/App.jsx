
import { BrowserRouter, Routes, Route } from "react-router-dom";

import "./components/DesignSystem.css";
import "./components/Components.css";

import { CartProvider } from "./context/CartContext";
import { ThemeProvider } from "./context/ThemeContext";

import Register from "./pages/Register";
import Login from "./pages/Login";
import VerifyEmail from "./pages/VerifyEmail";
import Landing from "./pages/Landing";
import Products from "./pages/Products";
import ProductDetails from "./pages/ProductDetails";
import Cart from "./pages/Cart";
import Checkout from "./pages/Checkout";
import OrderConfirmation from "./pages/OrderConfirmation";
import FarmerDashboard from "./pages/FarmerDashboard";
import CustomerOrders from "./pages/CustomerOrders";
import Help from "./pages/Help";
import FarmerGuidelines from "./pages/FarmerGuidelines";
import Contact from "./pages/Contact";
import About from "./pages/About";
import HowItWorks from "./pages/HowItWorks";
import ProtectedRoute from "./components/ProtectedRoute";
import ScrollToTop from "./components/ScrollToTop";
function App() {

    return (
        <ThemeProvider>
            <CartProvider>

            <BrowserRouter>

                <ScrollToTop />

                <Routes>

                    <Route
                        path="/"
                        element={<Landing />}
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
                    <Route path="/help" element={<Help />} />
                    <Route path="/help-faq" element={<Help />} />
                    <Route path="/farmer-guidelines" element={<FarmerGuidelines />} />
                    <Route path="/contact" element={<Contact />} />
                    <Route path="/about" element={<About />} />
                    <Route path="/how-it-works" element={<HowItWorks />} />
                    <Route path="/farmer/dashboard" element={<ProtectedRoute role="FARMER"><FarmerDashboard /></ProtectedRoute>} />
                    <Route path="/farmer/products" element={<ProtectedRoute role="FARMER"><FarmerDashboard /></ProtectedRoute>} />
                    <Route path="/farmer/add-product" element={<ProtectedRoute role="FARMER"><FarmerDashboard /></ProtectedRoute>} />
                    <Route path="/farmer/orders" element={<ProtectedRoute role="FARMER"><FarmerDashboard /></ProtectedRoute>} />
                    <Route path="/farmer/profile" element={<ProtectedRoute role="FARMER"><FarmerDashboard /></ProtectedRoute>} />

                </Routes>

            </BrowserRouter>

        </CartProvider>
        </ThemeProvider>
    );
}

export default App;
