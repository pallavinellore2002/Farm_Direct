import { Link } from "react-router-dom";
import useRole, { getPortalDestination } from "../hooks/useRole";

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

function YouTubeIcon() {
    return (
        <svg className="footer-social-icon" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <rect x="2" y="5" width="20" height="14" rx="4" stroke="currentColor" strokeWidth="2" />
            <path d="M10 9l5 3-5 3z" fill="currentColor" />
        </svg>
    );
}

function WhatsAppIcon() {
    return (
        <svg className="footer-social-icon" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path d="M12 2a10 10 0 0 0-8.5 15.3L2 22l4.4-1.8a10 10 0 1 0 5.6-20.4z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M9.5 9.5c.5 0 1 .5 1 1s-.5 1-.5 1l-.5 1 .5 1c0 .5.5 1 1 1s1-.5 1-1l0-1c0-.5 0-1 .5-1.5 1-1 1.5-2 1.5-2.5 0-1-1-1.5-1.5-1.5-.5 0-1 .5-1.5 1" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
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

export default function Footer() {
    const role = useRole();
    // Role-aware Products link using the server-verified role (never a URL param).
    const productsLink = role === "FARMER" ? "/farmer/products" : "/products";
    // Customer Portal always goes to login regardless of role.
    const customerPortalLink = "/login";
    // Farmer Portal keeps role-based navigation.
    const farmerPortalLink = getPortalDestination(role, "farmer");

    const quickLinks = [
        { label: "Home", to: "/" },
        { label: "About Us", to: "/about" },
        { label: "Products", to: productsLink },
        { label: "Contact", to: "/contact" },
    ];

    const exploreLinks = [
        { label: "Customer Portal", to: customerPortalLink },
        { label: "Farmer Portal", to: farmerPortalLink },
        { label: "How It Works", to: "/how-it-works" },
    ];

    const supportLinks = [
        { label: "Help & FAQ", to: "/help" },
        { label: "Guidelines for Farmers", to: "/farmer-guidelines" },
        { label: "Contact Support", to: "/contact" },
    ];

    return (
        <footer className="footer">
            <div className="footer-container">
                <div className="footer-content">
                    <div className="footer-brand">
                        <div className="footer-brand-top">
                            <LeafIcon />
                            <span className="footer-brand-name">FarmDirect</span>
                        </div>
                        <p className="footer-tagline">
                            Fresh from farms, directly to your home.
                        </p>
                        <p className="footer-desc">
                            Connecting local farmers with customers through fresh, quality
                            agricultural products.
                        </p>
                    </div>

                    <div className="footer-section">
                        <h3 className="footer-section-title">Quick Links</h3>
                        <ul className="footer-links">
                            {quickLinks.map((link) => (
                                <li key={link.label}>
                                    <Link to={link.to}>{link.label}</Link>
                                </li>
                            ))}
                        </ul>
                    </div>

                    <div className="footer-section">
                        <h3 className="footer-section-title">Explore</h3>
                        <ul className="footer-links">
                            {exploreLinks.map((link) => (
                                <li key={link.label}>
                                    <Link to={link.to}>{link.label}</Link>
                                </li>
                            ))}
                        </ul>
                    </div>

                    <div className="footer-section">
                        <h3 className="footer-section-title">Support</h3>
                        <ul className="footer-links">
                            {supportLinks.map((link) => (
                                <li key={link.label}>
                                    <Link to={link.to}>{link.label}</Link>
                                </li>
                            ))}
                        </ul>
                    </div>
                </div>

                <div className="footer-bottom">
                    <hr className="footer-divider" />
                    <div className="footer-bottom-content">
                        <p className="footer-copyright">
                            &copy; 2026 FarmDirect. All rights reserved.
                        </p>
                        <div className="footer-socials">
                            <span className="footer-social" title="Instagram" aria-label="Instagram">
                                <InstagramIcon />
                            </span>
                            <span className="footer-social" title="Facebook" aria-label="Facebook">
                                <FacebookIcon />
                            </span>
                            <span className="footer-social" title="YouTube" aria-label="YouTube">
                                <YouTubeIcon />
                            </span>
                            <span className="footer-social" title="WhatsApp" aria-label="WhatsApp">
                                <WhatsAppIcon />
                            </span>
                        </div>
                    </div>
                </div>
            </div>
        </footer>
    );
}
