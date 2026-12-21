
import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import {
    loginUser,
    getCurrentUser,
} from "../services/authService";

import "./Login.css";

function Login() {
    const navigate = useNavigate();

    const [formData, setFormData] = useState({
        email: "",
        password: "",
    });
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");

    function handleChange(event) {
        const { name, value } = event.target;
        setFormData((previousData) => ({
            ...previousData,
            [name]: value,
        }));
    }

    async function handleSubmit(event) {
        event.preventDefault();
        setError("");

        try {
            setLoading(true);
            const loginResponse = await loginUser(formData);
            const accessToken = loginResponse.access_token;
            localStorage.setItem("access_token", accessToken);
            const currentUser = await getCurrentUser(accessToken);
            if (currentUser.role === "FARMER") {
                navigate("/farmer/dashboard", { replace: true });
            } else if (currentUser.role === "CUSTOMER") {
                navigate("/customer/dashboard", { replace: true });
            } else {
                throw new Error("Your account has an unsupported user role.");
            }
        } catch (err) {
            localStorage.removeItem("access_token");
            setError(err.message || "Unable to login. Please try again.");
        } finally {
            setLoading(false);
        }
    }

    return (
        <div className="auth-page">
            <div className="auth-card">
                <div className="auth-brand">
                    <span className="leaf-icon" aria-hidden="true"></span>
                    <span>FarmDirect</span>
                </div>
                <h2 className="auth-title">Welcome Back!</h2>
                <p className="auth-subtitle">Login to your FarmDirect account.</p>

                <form onSubmit={handleSubmit}>
                    <label className="auth-label">Email Address</label>
                    <input
                        type="email"
                        name="email"
                        placeholder="Enter your email"
                        value={formData.email}
                        onChange={handleChange}
                        required
                        className="auth-input"
                    />

                    <label className="auth-label">Password</label>
                    <input
                        type="password"
                        name="password"
                        placeholder="Enter your password"
                        value={formData.password}
                        onChange={handleChange}
                        required
                        minLength={8}
                        className="auth-input"
                    />

                    <button
                        type="submit"
                        disabled={loading}
                        className="auth-button"
                    >
                        {loading ? "Logging in..." : "Login"}
                    </button>
                </form>

                {error && (
                    <p className="auth-message auth-error">{error}</p>
                )}

                <p className="auth-footer">
                    Don't have an account?{" "}
                    <Link to="/register" className="auth-link">Register here</Link>
                </p>
            </div>
        </div>
    );
}

export default Login;
