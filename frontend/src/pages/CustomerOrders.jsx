import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../services/api";
import CustomerNavbar from "../components/CustomerNavbar";
import OrderCard from "../components/OrderCard";
import CustomerFooter from "../components/CustomerFooter";
import "./CustomerOrders.css";

function CustomerOrders() {
    const [orders, setOrders] = useState([]);
    const [error, setError] = useState("");
    const [user, setUser] = useState(null);

    const load = () =>
        api("/customer/orders")
            .then(setOrders)
            .catch((err) => setError(err.message));

    useEffect(() => {
        load();
        api("/auth/me").then(setUser).catch(() => setUser(null));
    }, []);

    return (
        <div className="orders-page">
            <CustomerNavbar user={user} />

            <div className="orders-page-inner">
                <header className="orders-header">
                    <h1>My Orders</h1>
                    <p>Track your orders and their delivery status.</p>
                </header>

                {error && <p className="orders-error">{error}</p>}

                {orders.length === 0 ? (
                    <div className="empty-orders">
                        <h2>No orders yet.</h2>
                        <p>
                            Start shopping to see your orders here.
                        </p>
                        <Link to="/customer/dashboard" className="home-button">
                            Explore Products
                        </Link>
                    </div>
                ) : (
                    <div className="orders-list">
                        {orders.map((order) => (
                            <OrderCard
                                key={order.id}
                                order={order}
                                onAccept={() => {}}
                                onReject={() => {}}
                            />
                        ))}
                    </div>
                )}
            </div>

            <CustomerFooter />
        </div>
    );
}

export default CustomerOrders;
