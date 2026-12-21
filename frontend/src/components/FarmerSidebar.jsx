import { Link } from "react-router-dom";

const navItems = [
    { to: "/farmer/dashboard", label: "Dashboard", icon: "📊" },
    { to: "/farmer/products", label: "My Products", icon: "📦" },
    { to: "/farmer/add-product", label: "Add Product", icon: "➕" },
    { to: "/farmer/orders", label: "Orders", icon: "🧾" },
    { to: "/farmer/profile", label: "Profile", icon: "👤" },
];

export default function FarmerSidebar({ activePath }) {
    return (
        <aside className="farmer-sidebar">
            <nav className="sidebar-nav">
                {navItems.map((item) => {
                    const isActive = activePath === item.to;
                    return (
                        <Link
                            key={item.to}
                            to={item.to}
                            className={`sidebar-item ${isActive ? "active" : ""}`}
                        >
                            <span className="sidebar-item-icon">{item.icon}</span>
                            <span className="sidebar-item-label">{item.label}</span>
                        </Link>
                    );
                })}
            </nav>
        </aside>
    );
}
