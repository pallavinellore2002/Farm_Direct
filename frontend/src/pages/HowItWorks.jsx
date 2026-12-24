import { useState } from "react";
import { useNavigate } from "react-router-dom";
import PublicNavbar from "../components/PublicNavbar";
import Footer from "../components/Footer";
import useRole, { getPortalDestination } from "../hooks/useRole";
import "../components/InfoPage.css";

function FarmerIcon() {
    return (
        <svg className="step-icon" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <circle cx="12" cy="7" r="3" stroke="currentColor" strokeWidth="2" />
            <path d="M5 21c0-4 3-7 7-7s7 3 7 7" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        </svg>
    );
}

function CartIcon() {
    return (
        <svg className="step-icon" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <circle cx="9" cy="20" r="1.6" fill="currentColor" />
            <circle cx="18" cy="20" r="1.6" fill="currentColor" />
            <path d="M3 4h2l2 11h10l2-8H6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
    );
}

const farmerSteps = [
    "Register as a farmer and complete your profile.",
    "List products with a clear image, category, description, price per kg and available stock.",
    "Maintain stock and update prices as needed from My Products.",
    "Receive customer orders in the Orders section and review the details.",
    "Accept or reject orders; stock is deducted when you accept eligible items.",
    "If a price change is needed, propose a new price for the item — the customer can confirm or decline.",
];

const customerSteps = [
    "Register as a customer (or log in).",
    "Browse products and open a product to view details and images.",
    "Add items to your cart and proceed to checkout with delivery details.",
    "Track your order status in My Orders.",
    "If a farmer proposes a price, confirm or decline the proposal.",
    "Accepted items are fulfilled; the order status updates as it progresses.",
];

function StepList({ icon: Icon, steps }) {
    return (
        <div className="steps-grid">
            {steps.map((step, index) => (
                <div className="step-card" key={step}>
                    <div className="step-number">{index + 1}</div>
                    <div className="step-content">
                        <div className="step-icon-wrap">
                            <Icon />
                        </div>
                        <p>{step}</p>
                    </div>
                </div>
            ))}
        </div>
    );
}

export default function HowItWorks() {
    const role = useRole();
    const navigate = useNavigate();
    // Read auth state lazily (no effect needed).
    const [isAuthenticated] = useState(() => Boolean(localStorage.getItem("access_token")));

    const farmerCta = () => navigate("/register?role=FARMER");
    const shoppingCta = () => {
        if (isAuthenticated) {
            navigate(getPortalDestination(role, "customer"));
        } else {
            navigate("/login");
        }
    };

    return (
        <div className="info-page">
            <PublicNavbar />

            <main className="info-content">
                <section className="info-hero">
                    <h1>How FarmDirect Works</h1>
                    <p>
                        FarmDirect connects local farmers directly with customers. Farmers list
                        and manage products; customers browse, buy and track orders — all in one
                        simple platform.
                    </p>
                </section>

                <section className="info-card">
                    <div className="info-section">
                        <h2>
                            <span className="section-icon" aria-hidden="true">
                                <FarmerIcon />
                            </span>
                            How It Works for Farmers
                        </h2>
                        <StepList icon={FarmerIcon} steps={farmerSteps} />
                    </div>
                </section>

                <section className="info-card" style={{ marginTop: 24 }}>
                    <div className="info-section">
                        <h2>
                            <span className="section-icon" aria-hidden="true">
                                <CartIcon />
                            </span>
                            How It Works for Customers
                        </h2>
                        <StepList icon={CartIcon} steps={customerSteps} />
                    </div>
                </section>

                <div className="info-callout" style={{ marginTop: 24 }}>
                    <strong>Ready to get started?</strong> Choose the path that fits you.
                </div>

                <div className="cta-row">
                    <button type="button" className="primary-btn" onClick={farmerCta}>
                        Join as Farmer
                    </button>
                    <button type="button" className="cancel-btn" onClick={shoppingCta}>
                        Start Shopping
                    </button>
                </div>
            </main>

            <Footer />
        </div>
    );
}
