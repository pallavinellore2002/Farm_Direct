import { Link } from "react-router-dom";
import "./CustomerFooter.css";

function WhatsAppIcon() {
    return (
        <svg className="customer-footer-social-icon" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path d="M12 2a10 10 0 0 0-8.5 15.3L2 22l4.4-1.8a10 10 0 1 0 5.6-20.4z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M9.5 9.5c.5 0 1 .5 1 1s-.5 1-.5 1l-.5 1 .5 1c0 .5.5 1 1 1s1-.5 1-1l0-1c0-.5 0-1 .5-1.5 1-1 1.5-2 1.5-2.5 0-1-1-1.5-1.5-1.5-.5 0-1 .5-1.5 1" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        </svg>
    );
}

function YouTubeIcon() {
    return (
        <svg className="customer-footer-social-icon" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <rect x="2" y="5" width="20" height="14" rx="4" stroke="currentColor" strokeWidth="2" />
            <path d="M10 9l5 3-5 3z" fill="currentColor" />
        </svg>
    );
}

function InstagramIcon() {
    return (
        <svg className="customer-footer-social-icon" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <rect x="3" y="3" width="18" height="18" rx="5" stroke="currentColor" strokeWidth="2" />
            <circle cx="12" cy="12" r="4" stroke="currentColor" strokeWidth="2" />
            <circle cx="17.5" cy="6.5" r="1.2" fill="currentColor" />
        </svg>
    );
}

function FacebookIcon() {
    return (
        <svg className="customer-footer-social-icon" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path d="M14 8h3V4h-3c-3 0-5 2-5 5v2H7v4h3v5h4v-5h3l1-4h-4V9c0-1 .5-2 2-2z" fill="currentColor" />
        </svg>
    );
}

function BasketIcon() {
    return (
        <svg className="customer-footer-brand-icon" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path d="M4 9h16l-1.5 11a2 2 0 0 1-2 1.5H7.5a2 2 0 0 1-2-1.5L4 9z" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
            <path d="M9 9V7a3 3 0 0 1 6 0v2" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            <circle cx="9" cy="14" r="1.2" fill="currentColor" />
            <circle cx="15" cy="14" r="1.2" fill="currentColor" />
        </svg>
    );
}

function CartIcon() {
    return (
        <svg className="customer-footer-section-icon" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <circle cx="9" cy="20" r="1.6" fill="currentColor" />
            <circle cx="18" cy="20" r="1.6" fill="currentColor" />
            <path d="M3 4h2l2 11h10l2-8H6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
    );
}

function HelpIcon() {
    return (
        <svg className="customer-footer-section-icon" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="2" />
            <path d="M9.5 9.5c0-1.7 1.5-3 2.5-3s2.5 1.3 2.5 3c0 1.8-2.5 2.2-2.5 3.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            <circle cx="12" cy="17" r="1" fill="currentColor" />
        </svg>
    );
}

function InfoIcon() {
    return (
        <svg className="customer-footer-section-icon" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="2" />
            <path d="M12 11v6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            <circle cx="12" cy="7.5" r="1" fill="currentColor" />
        </svg>
    );
}

export default function CustomerFooter() {
    const shopLinks = [
        { label: "Dashboard", to: "/customer/dashboard" },
        { label: "Products", to: "/products" },
        { label: "Cart", to: "/cart" },
        { label: "My Orders", to: "/customer/orders" },
    ];

    const helpLinks = [
        { label: "Help & FAQ", to: "/help" },
        { label: "Guidelines for Farmers", to: "/farmer-guidelines" },
        { label: "Contact Support", to: "/contact" },
    ];

    const aboutLinks = [
        { label: "About Us", to: "/about" },
        { label: "Our Farmers", to: "/" },
        { label: "How It Works", to: "/how-it-works" },
        { label: "Privacy Policy", to: "/" },
        { label: "Terms & Conditions", to: "/" },
    ];

    return (
        <footer className="customer-footer">
            <div className="customer-footer-inner">
                <div className="customer-footer-grid">
                    <div className="customer-footer-column footer-brand-column">
                        <div className="customer-footer-brand">
                            <BasketIcon />
                            <span className="customer-footer-brand-name">FarmDirect</span>
                        </div>
                        <p className="customer-footer-role">For Customers</p>
                        <p className="customer-footer-desc">
                            Buy fresh, local and high-quality agricultural products directly from farmers.
                        </p>
                    </div>

                    <div className="customer-footer-column">
                        <h3 className="customer-footer-column-title">
                            <CartIcon /> Shop
                        </h3>
                        <ul className="customer-footer-links">
                            {shopLinks.map((link) => (
                                <li key={link.label}>
                                    <Link to={link.to}>{link.label}</Link>
                                </li>
                            ))}
                        </ul>
                    </div>

                    <div className="customer-footer-column">
                        <h3 className="customer-footer-column-title">
                            <HelpIcon /> Support
                        </h3>
                        <ul className="customer-footer-links">
                            {helpLinks.map((link) => (
                                <li key={link.label}>
                                    <Link to={link.to}>{link.label}</Link>
                                </li>
                            ))}
                        </ul>
                    </div>

                    <div className="customer-footer-column">
                        <h3 className="customer-footer-column-title">
                            <InfoIcon /> About FarmDirect
                        </h3>
                        <ul className="customer-footer-links">
                            {aboutLinks.map((link) => (
                                <li key={link.label}>
                                    <Link to={link.to}>{link.label}</Link>
                                </li>
                            ))}
                        </ul>
                    </div>
                </div>

                <div className="customer-footer-bottom">
                    <hr className="customer-footer-divider" />
                    <div className="customer-footer-bottom-content">
                        <p className="customer-footer-copyright">
                            &copy; 2026 FarmDirect. Fresh from farms, directly to your home.
                        </p>
                        <div className="customer-footer-socials">
                            <span className="customer-footer-social" title="WhatsApp" aria-label="WhatsApp">
                                <WhatsAppIcon />
                            </span>
                            <span className="customer-footer-social" title="YouTube" aria-label="YouTube">
                                <YouTubeIcon />
                            </span>
                            <span className="customer-footer-social" title="Instagram" aria-label="Instagram">
                                <InstagramIcon />
                            </span>
                            <span className="customer-footer-social" title="Facebook" aria-label="Facebook">
                                <FacebookIcon />
                            </span>
                        </div>
                    </div>
                </div>
            </div>
        </footer>
    );
}
