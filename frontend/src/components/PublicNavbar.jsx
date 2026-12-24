import { Link } from "react-router-dom";

// Shared public navigation bar: clickable logo -> "/" and only Login/Register.
export default function PublicNavbar() {
    return (
        <nav className="info-navbar">
            <Link to="/" className="logo-link" aria-label="FarmDirect home">
                <span className="leaf-icon" aria-hidden="true"></span>
                <span className="logo">FarmDirect</span>
            </Link>
            <div className="info-nav-links">
                <Link to="/login">Login</Link>
                <Link to="/register" className="register-btn">Register</Link>
            </div>
        </nav>
    );
}
