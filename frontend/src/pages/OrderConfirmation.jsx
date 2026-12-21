
import { Link, useLocation } from "react-router-dom";
import "./OrderConfirmation.css";

function OrderConfirmation() {

    const location = useLocation();

    const orderData = location.state;

    if (!orderData) {
        return (
            <div className="confirmation-page">
                <h2>No order information found.</h2>
                <Link to="/products">Continue Shopping</Link>
            </div>
        );
    }

    const {
        customerDetails,
        farmerOrders,
        cartTotal,
        cartCount
    } = orderData;

    return (
        <div className="confirmation-page">

            <div className="confirmation-card">

                <div className="success-icon">✓</div>

                <h1>Order Placed Successfully!</h1>

                <p>
                    Thank you for choosing FarmDirect.
                </p>

                <h2>Delivery Information</h2>

                <p>{customerDetails.customer_name}</p>
                <p>{customerDetails.mobile_number}</p>
                <p>{customerDetails.delivery_address}</p>
                <p>
                    {customerDetails.city} - {customerDetails.pin_code}
                </p>

                <h2>Order Summary</h2>

                {Object.entries(farmerOrders).map(
                    ([farmerName, products]) => (

                        <div
                            className="confirmation-farmer"
                            key={farmerName}
                        >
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

                <div className="confirmation-total">
                    <p>Total Quantity: {cartCount} kg</p>
                    <h3>Total Amount: ₹{cartTotal}</h3>
                </div>

                <Link to="/products" className="home-button">
                    Continue Shopping
                </Link>

            </div>

        </div>
    );
}

export default OrderConfirmation;
