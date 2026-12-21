export default function Footer() {
    return (
        <footer className="footer">
            <div className="footer-content">
                <div className="footer-brand">
                    <span className="leaf-icon" aria-hidden="true"></span>
                    <span>FarmDirect</span>
                </div>
                <p className="footer-text">
                    Connecting farmers directly with customers. Fresh, local,
                    high-quality agricultural products.
                </p>
            </div>
            <div className="footer-links">
                <a href="/">Home</a>
                <a href="/about">About</a>
                <a href="/login">Login</a>
                <a href="/register">Register</a>
            </div>
            <p className="footer-copyright">
                &copy; 2026 FarmDirect. Supporting Local Farmers.
            </p>
        </footer>
    );
}
