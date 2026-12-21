import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../services/api";

function CustomerOrders() {
    const [orders, setOrders] = useState([]); const [error, setError] = useState("");
    const load = () => api("/customer/orders").then(setOrders).catch((err) => setError(err.message));
    useEffect(() => { load(); }, []);
    const cancel = async (order, item) => { try { await api(`/customer/orders/${order.id}/items/${item.id}/cancel`, { method: "POST" }); load(); } catch (err) { setError(err.message); } };
    return <main className="products-page"><div className="cart-navigation"><Link to="/customer/dashboard">Browse products</Link></div><header className="products-header"><h1>My orders</h1><p>Track orders awaiting your farmer’s review.</p></header>{error && <p className="no-products">{error}</p>}<section className="cart-items">{orders.length ? orders.map((order) => <article className="cart-item" key={order.id}><div className="cart-item-info"><h3>Order #{order.id}</h3><p>Status: {order.status.replaceAll("_", " ")}</p>{order.items.map((item) => <p key={item.id}>{item.product_name} — {item.quantity_kg} kg · ₹{item.quoted_unit_price} · {item.status} {item.status === "PENDING" && <button className="remove-btn" onClick={() => cancel(order, item)}>Cancel item</button>}</p>)}</div></article>) : <p className="no-products">No orders yet.</p>}</section></main>;
}
export default CustomerOrders;
