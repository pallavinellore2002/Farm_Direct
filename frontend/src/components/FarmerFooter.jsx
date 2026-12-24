import { Link } from "react-router-dom";
import "./FarmerFooter.css";

function WhatsAppIcon() {
    return (
        <svg className="footer-social-icon" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path d="M12 2a10 10 0 0 0-8.5 15.3L2 22l4.4-1.8a10 10 0 1 0 5.6-20.4z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M9.5 9.5c.5 0 1 .5 1 1s-.5 1-.5 1l-.5 1 .5 1c0 .5.5 1 1 1s1-.5 1-1l0-1c0-.5 0-1 .5-1.5 1-1 1.5-2 1.5-2.5 0-1-1-1.5-1.5-1.5-.5 0-1 .5-1.5 1" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        </svg>
    );
}

function YouTubeIcon() {
    return (
        <svg className="footer-social-icon" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <rect x="2" y="5" width="20" height="14" rx="4" stroke="currentColor" strokeWidth="2" />
            <path d="M10 9l5 3-5 3z" fill="currentColor" />
        </svg>
    );
}

function InstagramIcon() {
    return (
        <svg className="footer-social-icon" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <rect x="3" y="3" width="18" height="18" rx="5" stroke="currentColor" strokeWidth="2" />
            <circle cx="12" cy="12" r="4" stroke="currentColor" strokeWidth="2" />
            <circle cx="17.5" cy="6.5" r="1.2" fill="currentColor" />
        </svg>
    );
}

function FacebookIcon() {
    return (
        <svg className="footer-social-icon" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path d="M14 8h3V4h-3c-3 0-5 2-5 5v2H7v4h3v5h4v-5h3l1-4h-4V9c0-1 .5-2 2-2z" fill="currentColor" />
        </svg>
    );
}

function LeafIcon() {
    return (
        <svg className="footer-brand-icon" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path d="M12 2C7 2 3 6 3 11c0 5 4 9 9 9 5 0 9-4 9-9 0-5-4-9-9-9z" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
            <path d="M12 22V11" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            <path d="M12 11c0-3 2-5 5-5 0 3-2 5-5 5zm0 0c0-3-2-5-5-5 0 3 2 5 5 5z" fill="currentColor" />
        </svg>
    );
}

function HelpIcon() {
    return (
        <svg className="footer-section-icon" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="2" />
            <path d="M9.5 9.5c0-1.7 1.5-3 2.5-3s2.5 1.3 2.5 3c0 1.8-2.5 2.2-2.5 3.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            <circle cx="12" cy="17" r="1" fill="currentColor" />
        </svg>
    );
}

function FarmersIcon() {
    return (
        <svg className="footer-section-icon" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <circle cx="12" cy="7" r="3" stroke="currentColor" strokeWidth="2" />
            <path d="M5 21c0-4 3-7 7-7s7 3 7 7" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        </svg>
    );
}

function LinkIcon() {
    return (
        <svg className="footer-section-icon" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path d="M10 14a4 4 0 0 0 6 0l2-2a4 4 0 0 0-6-6l-1 1" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            <path d="M14 10a4 4 0 0 0-6 0l-2 2a4 4 0 0 0 6 6l1-1" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        </svg>
    );
}

export default function FarmerFooter() {
    const quickLinks = [
        { label: "Dashboard", to: "/farmer/dashboard" },
        { label: "My Products", to: "/farmer/products" },
        { label: "Add Product", to: "/farmer/add-product" },
        { label: "Orders", to: "/farmer/orders" },
        { label: "My Profile", to: "/farmer/profile" },
    ];

    const supportLinks = [
        { label: "Help & FAQ", to: "/help" },
        { label: "Guidelines for Farmers", to: "/farmer-guidelines" },
        { label: "Contact Support", to: "/contact" },
    ];

    return (
        <footer className="farmer-footer">
            <div className="farmer-footer-inner">
                <div className="farmer-footer-grid">
                    <div className="farmer-footer-column footer-brand-column">
                        <div className="farmer-footer-brand">
                            <LeafIcon />
                            <span className="farmer-footer-brand-name">FarmDirect</span>
                        </div>
                        <p className="farmer-footer-role">For Farmers</p>
                        <p className="farmer-footer-desc">
                            Manage your products, track orders, update stock, and reach customers directly.
                        </p>
                    </div>

                    <div className="farmer-footer-column">
                        <h3 className="farmer-footer-column-title">
                            <LinkIcon /> Farmer Quick Links
                        </h3>
                        <ul className="farmer-footer-links">
                            {quickLinks.map((link) => (
                                <li key={link.label}>
                                    <Link to={link.to}>{link.label}</Link>
                                </li>
                            ))}
                        </ul>
                    </div>

                    <div className="farmer-footer-column">
                        <h3 className="farmer-footer-column-title">
                            <HelpIcon /> Support
                        </h3>
                        <ul className="farmer-footer-links">
                            {supportLinks.map((link) => (
                                <li key={link.label}>
                                    <Link to={link.to}>{link.label}</Link>
                                </li>
                            ))}
                        </ul>
                    </div>

                    <div className="farmer-footer-column">
                        <h3 className="farmer-footer-column-title">
                            <FarmersIcon /> Stay Connected
                        </h3>
                        <p className="farmer-footer-desc">
                            Get updates about orders, features and farming tips.
                        </p>
                        <div className="farmer-footer-socials">
                            <span className="farmer-footer-social" title="WhatsApp" aria-label="WhatsApp">
                                <WhatsAppIcon />
                            </span>
                            <span className="farmer-footer-social" title="YouTube" aria-label="YouTube">
                                <YouTubeIcon />
                            </span>
                            <span className="farmer-footer-social" title="Instagram" aria-label="Instagram">
                                <InstagramIcon />
                            </span>
                            <span className="farmer-footer-social" title="Facebook" aria-label="Facebook">
                                <FacebookIcon />
                            </span>
                        </div>
                    </div>
                </div>

                <div className="farmer-footer-bottom">
                    <hr className="farmer-footer-divider" />
                    <p>&copy; 2026 FarmDirect. Empowering Local Farmers.</p>
                </div>
            </div>
        </footer>
    );
}
