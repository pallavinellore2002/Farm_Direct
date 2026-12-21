
import "./Home.css";

function Home() {
    return (
        <div className="home-page">

            {/* Navigation Bar */}
            <nav className="navbar">
                <h2 className="logo">FarmDirect</h2>

                <div className="nav-links">
                    <a href="/">Home</a>
                    <a href="/products">Products</a>
                    <a href="#about">About</a>
                    <a href="/login">Login</a>
                    <a href="/register" className="register-btn">
                        Register
                    </a>
                </div>
            </nav>

            {/* Hero Section */}
            <section className="hero">
                <div className="hero-content">
                    <h1>
                        Fresh From Farms,
                        <span> Directly To You.</span>
                    </h1>

                    <p>
                        Buy fresh agricultural products directly from
                        local farmers. Support farmers and enjoy
                        quality products at fair prices.
                    </p>

                    <div className="hero-buttons">
                        <a href="/products" className="primary-btn">
                            Explore Products
                        </a>

                        <a href="/register" className="secondary-btn">
                            Join FarmDirect
                        </a>
                    </div>
                </div>
            </section>

            {/* Categories Section */}
            <section className="categories">
                <h2>Explore Our Categories</h2>

                <div className="category-container">
                    <div className="category-card">
                        <span>🥬</span>
                        <h3>Vegetables</h3>
                    </div>

                    <div className="category-card">
                        <span>🍎</span>
                        <h3>Fruits</h3>
                    </div>

                    <div className="category-card">
                        <span>🌾</span>
                        <h3>Grains</h3>
                    </div>

                    <div className="category-card">
                        <span>🌱</span>
                        <h3>Other Products</h3>
                    </div>
                </div>
            </section>

            {/* About Section */}
            <section className="about" id="about">
                <h2>Why Choose FarmDirect?</h2>

                <p>
                    FarmDirect connects farmers and customers through
                    a simple digital platform. Farmers can sell their
                    agricultural products directly, while customers
                    can discover fresh products from local farms.
                </p>
            </section>

            {/* Footer */}
            <footer className="footer">
                <p>© 2026 FarmDirect. Supporting Local Farmers.</p>
            </footer>

        </div>
    );
}

export default Home;
