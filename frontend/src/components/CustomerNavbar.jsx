import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useCart } from "../context/CartContext";
import ThemeToggle from "./ThemeToggle";
import ProfileDropdown from "./ProfileDropdown";

export default function CustomerNavbar({ user }) {
    const { cartCount } = useCart();
    const navigate = useNavigate();
    const [searchTerm, setSearchTerm] = useState("");

    const handleSearch = (event) => {
        setSearchTerm(event.target.value);
        if (event.key === "Enter") {
            navigate(`/customer/dashboard?search=${encodeURIComponent(searchTerm.trim())}`);
        }
    };

    return (
        <nav className="top-nav">
            <div className="nav-left">
                <Link to="/customer/dashboard" className="brand-link">
                    <div className="brand">
                        <span className="leaf-icon" aria-hidden="true"></span>
                        <span>FarmDirect</span>
                    </div>
                </Link>
            </div>
            <div className="nav-center">
                <div className="search-box">
                    <input
                        type="text"
                        placeholder="Search products..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        onKeyDown={handleSearch}
                    />
                    <button className="search-btn" onClick={() => navigate(`/customer/dashboard?search=${encodeURIComponent(searchTerm.trim())}`)}>
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                            <circle cx="11" cy="11" r="8" />
                            <line x1="21" y1="21" x2="16.65" y2="16.65" />
                        </svg>
                    </button>
                </div>
            </div>
            <div className="nav-right">
                <ThemeToggle />
                <button
                    className="nav-btn cart-icon-btn"
                    onClick={() => navigate("/cart")}
                    aria-label="View Cart"
                >
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <circle cx="9" cy="21" r="1" />
                        <circle cx="20" cy="21" r="1" />
                        <path d="M1 1h4l2.6 12h12l2.6-12" />
                        <path d="M3.5 15l1.34 5.66L8.5 21l6.1-4 1.4-6L18.3 6H10.5" />
                    </svg>
                    <span className="cart-count-badge">{cartCount}</span>
                </button>
                <button className="nav-btn my-orders-btn" onClick={() => navigate("/customer/orders")}>
                    My Orders
                </button>
                {user && <ProfileDropdown user={user} />}
            </div>
        </nav>
    );
}
