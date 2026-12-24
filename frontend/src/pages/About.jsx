import { Link } from "react-router-dom";
import PublicNavbar from "../components/PublicNavbar";
import Footer from "../components/Footer";
import "../components/InfoPage.css";

const OFFERINGS = [
    {
        group: "For Farmers",
        items: [
            "Add, edit and remove agricultural products",
            "Set prices per kg and manage available stock",
            "Receive, accept, reject and manage customer orders",
            "Handle per-item price-change proposals and cancellations",
        ],
    },
    {
        group: "For Customers",
        items: [
            "Browse fresh agricultural products from local farms",
            "Add items to a cart and check out with delivery details",
            "Track order status and respond to price proposals",
            "View order history in My Orders",
        ],
    },
];

const STEPS = [
    "A farmer lists products with prices and available stock.",
    "A customer browses products and places an order.",
    "The farmer reviews the order and accepts or rejects it (stock is deducted on acceptance).",
    "If a price change is proposed, the customer confirms or declines before the item is fulfilled.",
    "Accepted items are processed and the customer can track the order status.",
];

export default function About() {
    return (
        <div className="info-page">
            <PublicNavbar />

            <main className="info-content">
                <div className="info-hero">
                    <h1>About FarmDirect</h1>
                    <p>
                        FarmDirect is a platform that connects local farmers directly with
                        customers, cutting out intermediaries so fresh produce can move from
                        farm to home more efficiently.
                    </p>
                </div>

                <div className="info-card">
                    <section className="info-section">
                        <h2>
                            <span className="section-icon" aria-hidden="true">1.</span>
                            About FarmDirect
                        </h2>
                        <p>
                            FarmDirect is an agricultural marketplace that lets farmers sell
                            their products directly to customers. It provides a shared space
                            for listing products, managing stock and orders, and for customers
                            to discover and buy fresh produce.
                        </p>
                    </section>

                    <section className="info-section">
                        <h2>
                            <span className="section-icon" aria-hidden="true">2.</span>
                            Our Story
                        </h2>
                        <p>
                            FarmDirect was created to make it easier for farmers to reach buyers
                            directly and for customers to access fresh, local agricultural
                            products. The platform focuses on simple, transparent tools for both
                            sides of the market.
                        </p>
                    </section>

                    <section className="info-section">
                        <h2>
                            <span className="section-icon" aria-hidden="true">3.</span>
                            Our Mission
                        </h2>
                        <p>
                            Our mission is to connect farmers directly with customers, reducing
                            unnecessary middlemen and helping fresh products move from farm to
                            home more efficiently.
                        </p>
                    </section>

                    <section className="info-section">
                        <h2>
                            <span className="section-icon" aria-hidden="true">4.</span>
                            What We Offer
                        </h2>
                        <div className="contact-layout">
                            {OFFERINGS.map((offering) => (
                                <div key={offering.group}>
                                    <h3 style={{ margin: "0 0 10px", color: "var(--text-primary)" }}>
                                        {offering.group}
                                    </h3>
                                    <ul style={{ margin: 0, paddingLeft: 22, color: "var(--text-secondary)" }}>
                                        {offering.items.map((item) => (
                                            <li key={item} style={{ marginBottom: 6 }}>
                                                {item}
                                            </li>
                                        ))}
                                    </ul>
                                </div>
                            ))}
                        </div>
                    </section>

                    <section className="info-section">
                        <h2>
                            <span className="section-icon" aria-hidden="true">5.</span>
                            How FarmDirect Works
                        </h2>
                        <ol>
                            {STEPS.map((step) => (
                                <li key={step} style={{ marginBottom: 8 }}>
                                    {step}
                                </li>
                            ))}
                        </ol>
                    </section>

                    <section className="info-section">
                        <h2>
                            <span className="section-icon" aria-hidden="true">6.</span>
                            Our Vision
                        </h2>
                        <p>
                            Our vision is to support local agriculture and make fresh products
                            more accessible by connecting farmers and customers through a reliable
                            digital platform.
                        </p>
                    </section>
                </div>

                <div style={{ marginTop: 24, display: "flex", gap: 12, flexWrap: "wrap" }}>
                    <Link to="/products" className="primary-btn" style={{ textAlign: "center", textDecoration: "none" }}>
                        Browse Products
                    </Link>
                    <Link to="/contact" className="cancel-btn" style={{ textAlign: "center", textDecoration: "none", padding: "12px 20px", border: "1px solid var(--border-color)", borderRadius: "var(--radius-md)", fontWeight: 600 }}>
                        Contact Support
                    </Link>
                </div>
            </main>

            <Footer />
        </div>
    );
}
