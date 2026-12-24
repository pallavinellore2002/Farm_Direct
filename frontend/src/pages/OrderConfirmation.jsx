import { Link, useLocation } from "react-router-dom";
import CustomerFooter from "../components/CustomerFooter";
import "./OrderConfirmation.css";

function OrderConfirmation() {
    const location = useLocation();
    const orderData = location.state;

    if (!orderData) {
        return (
            <div className="confirmation-page">
                <div className="confirmation-page-inner">
                    <div className="confirmation-card">
                        <div className="success-icon">✓</div>
                        <h1>Order Information Not Found</h1>
                        <p>No order information found.</p>
                        <Link to="/customer/dashboard" className="home-button">
                            Continue Shopping
                        </Link>
                    </div>
                </div>
                <CustomerFooter />
            </div>
        );
    }

    const { customerDetails, farmerOrders, cartTotal, cartCount, orders } =
        orderData;

    const orderId = orders?.[0]?.id || orders?.[0]?.order_id || "#N/A";
    const farmerOrderCount = Object.keys(farmerOrders).length;

    return (
        <div className="confirmation-page">
            <div className="confirmation-page-inner">
                <div className="confirmation-card">
                    <div className="success-icon">✓</div>
                    <h1>Order Placed Successfully!</h1>
                    <p>
                        Thank you for choosing FarmDirect. Your order has been
                        confirmed and will be delivered soon.
                    </p>

                    <div className="order-meta">
                        <div className="meta-item">
                            <span className="meta-label">Order ID</span>
                            <span className="meta-value">{orderId}</span>
                        </div>
                        <div className="meta-item">
                            <span className="meta-label">Total Amount</span>
                            <span className="meta-value">
                                ₹{cartTotal.toFixed(2)}
                            </span>
                        </div>
                        <div className="meta-item">
                            <span className="meta-label">Farmers</span>
                            <span className="meta-value">{farmerOrderCount}</span>
                        </div>
                        <div className="meta-item">
                            <span className="meta-label">Total Quantity</span>
                            <span className="meta-value">{cartCount} kg</span>
                        </div>
                    </div>

                    <div className="confirmation-delivery">
                        <h2>Delivery Information</h2>
                        <p>{customerDetails.customer_name}</p>
                        <p>{customerDetails.mobile_number}</p>
                        <p>{customerDetails.delivery_address}</p>
                        <p>
                            {customerDetails.city} - {customerDetails.pin_code}
                        </p>
                    </div>

                    <div className="confirmation-summary">
                        <h2>Order Summary</h2>
                        {Object.entries(farmerOrders).map(
                            ([farmerName, products]) => (
                                <div className="confirmation-farmer" key={farmerName}>
                                    <h3>Farmer: {farmerName}</h3>
                                    {products.map((item) => (
                                        <p key={item.id}>
                                            {item.product_name} - {item.quantity} kg
                                            - ₹{item.price_per_kg * item.quantity}
                                        </p>
                                    ))}
                                </div>
                            )
                        )}
                    </div>

                    <div className="confirmation-total">
                        <p>Total Quantity: {cartCount} kg</p>
                        <h3>Total Amount: ₹{cartTotal.toFixed(2)}</h3>
                    </div>

                    <div className="confirmation-actions">
                        <Link to="/customer/orders" className="home-button view-orders">
                            View My Orders
                        </Link>
                        <Link to="/customer/dashboard" className="home-button continue-shopping">
                            Continue Shopping
                        </Link>
                    </div>
                </div>
            </div>
            <CustomerFooter />
        </div>
    );
}

export default OrderConfirmation;

