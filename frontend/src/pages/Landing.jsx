import { useNavigate } from "react-router-dom";
import PublicNavbar from "../components/PublicNavbar";
import Footer from "../components/Footer";
import "./Home.css";

export default function Landing() {
    const navigate = useNavigate();

    const handleShopNow = () => {
        const token = localStorage.getItem("access_token");
        if (token) {
            navigate("/customer/dashboard");
        } else {
            navigate("/login");
        }
    };

    const handleJoinAsFarmer = () => {
        navigate("/register?role=FARMER");
    };

    return (
        <div className="home-page">
            <PublicNavbar />

            <section className="hero">
                <div className="hero-content">
                    <h1>
                        Connect Farmers Directly<span> with Customers</span>
                    </h1>
                    <p>
                        Buy fresh, local and high quality agricultural products
                        directly from farmers.
                    </p>
                    <div className="hero-buttons">
                        <button
                            className="primary-btn"
                            onClick={handleShopNow}
                        >
                            Shop Now
                        </button>
                        <button
                            className="secondary-btn"
                            onClick={handleJoinAsFarmer}
                        >
                            Join as Farmer
                        </button>
                    </div>
                </div>
                <div className="hero-image">
                    <img
                        src="https://images.unsplash.com/photo-1542838132-92c53300491e?w=800&auto=format&fit=crop&q=80"
                        alt="Fresh agricultural produce in a wicker basket"
                    />
                </div>
            </section>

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

            <section className="about" id="about">
                <div className="about-content">
                    <h2>Why Choose FarmDirect?</h2>
                    <p>
                        FarmDirect connects farmers and customers through a
                        simple digital platform. Farmers can sell their
                        agricultural products directly, while customers can
                        discover fresh products from local farms.
                    </p>
                </div>
            </section>

            <Footer />
        </div>
    );
}
