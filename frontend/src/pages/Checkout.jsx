import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useCart } from "../context/CartContext";
import { api } from "../services/api";
import "./Checkout.css";

function Checkout() {
    const { cartItems, cartTotal, cartCount, removeFromCart } = useCart();
    const navigate = useNavigate();
    const [details, setDetails] = useState({ customer_name: "", mobile_number: "", delivery_address: "", city: "", state: "", pin_code: "", instructions: "" });
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);
    const farmerOrders = cartItems.reduce((groups, item) => { (groups[item.farmer_name] ||= []).push(item); return groups; }, {});
    const submit = async (event) => {
        event.preventDefault(); setError("");
        if (!/^\d{6}$/.test(details.pin_code) || !/^\+?[0-9][0-9\-\s]{8,18}$/.test(details.mobile_number)) { setError("Enter a valid mobile number and 6-digit PIN code."); return; }
        try {
            setLoading(true);
            const result = await api("/customer/checkout", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...details, items: cartItems.map((item) => ({ product_id: item.id, quantity_kg: item.quantity })) }) });
            cartItems.forEach((item) => removeFromCart(item.id));
            navigate("/order-confirmation", { state: { customerDetails: details, farmerOrders: farmerOrders, orders: result.orders, cartTotal, cartCount } });
        } catch (requestError) { setError(requestError.message); } finally { setLoading(false); }
    };
    if (!cartItems.length) return <div className="checkout-page"><h2>Your cart is empty.</h2><Link to="/customer/dashboard">Explore Products</Link></div>;
    return <div className="checkout-page"><h1>Checkout</h1><div className="checkout-container">
        <form className="customer-form" onSubmit={submit}><h2>Delivery Information</h2>
            {[["customer_name", "Customer Name"], ["mobile_number", "Mobile Number"], ["delivery_address", "Delivery Address"], ["city", "City"], ["state", "State"], ["pin_code", "PIN Code"], ["instructions", "Additional Delivery Instructions (optional)"]].map(([name, label]) => <label key={name}>{label}{name === "delivery_address" || name === "instructions" ? <textarea required={name !== "instructions"} name={name} value={details[name]} onChange={(e) => setDetails({ ...details, [name]: e.target.value })} /> : <input required name={name} value={details[name]} onChange={(e) => setDetails({ ...details, [name]: e.target.value })} />}</label>)}
            {error && <p className="checkout-error">{error}</p>}<button type="submit" className="place-order-btn" disabled={loading}>{loading ? "Placing orders…" : "Place Order"}</button>
        </form>
        <div className="order-summary"><h2>Order Summary</h2>{Object.entries(farmerOrders).map(([farmer, items]) => <div className="farmer-order" key={farmer}><h3>Farmer: {farmer}</h3>{items.map((item) => <div className="summary-product" key={item.id}><span>{item.product_name} ({item.quantity} kg)</span><span>₹{item.price_per_kg * item.quantity}</span></div>)}</div>)}<div className="checkout-total"><p>Total Quantity: {cartCount} kg</p><h3>Total Amount: ₹{cartTotal.toFixed(2)}</h3></div></div>
    </div></div>;
}
export default Checkout;
