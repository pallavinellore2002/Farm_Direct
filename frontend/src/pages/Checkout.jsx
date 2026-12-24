import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useCart } from "../context/CartContext";
import { api } from "../services/api";
import CustomerNavbar from "../components/CustomerNavbar";
import CustomerFooter from "../components/CustomerFooter";
import "./Checkout.css";

function Checkout() {
    const { cartItems, cartTotal, cartCount, removeFromCart } = useCart();
    const navigate = useNavigate();
    const [details, setDetails] = useState({
        customer_name: "",
        mobile_number: "",
        delivery_address: "",
        city: "",
        state: "",
        pin_code: "",
        instructions: "",
    });
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);

    const farmerOrders = cartItems.reduce((groups, item) => {
        (groups[item.farmer_name] ||= []).push(item);
        return groups;
    }, {});

    const handleChange = (event) => {
        const { name, value } = event.target;
        setDetails((prev) => ({ ...prev, [name]: value }));
    };

    const submit = async (event) => {
        event.preventDefault();
        setError("");
        if (!/^\d{6}$/.test(details.pin_code)) {
            setError("Enter a valid 6-digit PIN code.");
            return;
        }
        if (!/^\+?[0-9][0-9\-\s]{8,18}$/.test(details.mobile_number)) {
            setError("Enter a valid mobile number.");
            return;
        }
        try {
            setLoading(true);
            const result = await api("/customer/checkout", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    ...details,
                    items: cartItems.map((item) => ({
                        product_id: item.id,
                        quantity_kg: item.quantity,
                    })),
                }),
            });
            cartItems.forEach((item) => removeFromCart(item.id));
            navigate("/order-confirmation", {
                state: {
                    customerDetails: details,
                    farmerOrders: farmerOrders,
                    orders: result.orders,
                    cartTotal,
                    cartCount,
                },
            });
        } catch (requestError) {
            setError(requestError.message);
        } finally {
            setLoading(false);
        }
    };

    if (!cartItems.length) {
        return (
            <div className="checkout-page">
            <CustomerNavbar />
                <div className="checkout-page-inner">
                    <div className="empty-state">
                        <h2>Your cart is empty.</h2>
                        <Link to="/customer/dashboard">Explore Products</Link>
                    </div>
                </div>
                <CustomerFooter />
            </div>
        );
    }

    return (
        <div className="checkout-page">
            <CustomerNavbar />
            <div className="checkout-page-inner">
                <header className="checkout-header">
                    <h1>Checkout</h1>
                    <p>Enter your delivery details to complete your order.</p>
                </header>

                <form className="checkout-container" onSubmit={submit}>
                    <section className="customer-form">
                        <h2>Delivery Information</h2>
                        <div className="form-grid">
                            <label htmlFor="co-name">Full Name</label>
                            <input id="co-name" name="customer_name" value={details.customer_name} onChange={handleChange} required />

                            <label htmlFor="co-mobile">Mobile Number</label>
                            <input id="co-mobile" name="mobile_number" value={details.mobile_number} onChange={handleChange} required />

                            <label htmlFor="co-address">Delivery Address</label>
                            <input id="co-address" name="delivery_address" value={details.delivery_address} onChange={handleChange} required />

                            <label htmlFor="co-city">City</label>
                            <input id="co-city" name="city" value={details.city} onChange={handleChange} required />

                            <label htmlFor="co-state">State</label>
                            <input id="co-state" name="state" value={details.state} onChange={handleChange} required />

                            <label htmlFor="co-pin">PIN Code</label>
                            <input id="co-pin" name="pin_code" value={details.pin_code} onChange={handleChange} required maxLength={6} />

                            <label htmlFor="co-instructions">Additional Instructions (optional)</label>
                            <textarea id="co-instructions" name="instructions" value={details.instructions} onChange={handleChange} />
                        </div>

                        {error && <p className="checkout-error">{error}</p>}

                        <button type="submit" className="place-order-btn" disabled={loading}>
                            {loading ? "Placing orders…" : "Place Order"}
                        </button>
                    </section>

                    <aside className="order-summary">
                        <h2>Order Summary</h2>
                        {Object.entries(farmerOrders).map(([farmer, items]) => (
                            <div className="farmer-order" key={farmer}>
                                <h3>Farmer: {farmer}</h3>
                                {items.map((item) => (
                                    <div className="summary-product" key={item.id}>
                                        <span>{item.product_name} ({item.quantity} kg)</span>
                                        <span>₹{item.price_per_kg * item.quantity}</span>
                                    </div>
                                ))}
                            </div>
                        ))}
                        <div className="checkout-total">
                            <p>Total Quantity: {cartCount} kg</p>
                            <h3>Total Amount: ₹{cartTotal.toFixed(2)}</h3>
                        </div>
                    </aside>
                </form>
            </div>
            <CustomerFooter />
        </div>
    );
}

export default Checkout;
