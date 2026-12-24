import { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { registerUser } from "../services/authService";
import "./Register.css";

function Register() {
    const navigate = useNavigate();
    const [searchParams] = useSearchParams();
    const roleParam = searchParams.get("role");
    const initialRole =
        roleParam === "FARMER" || roleParam === "CUSTOMER" ? roleParam : "";
    const [formData, setFormData] = useState({
        name: "",
        email: "",
        phone_number: "",
        password: "",
        role: initialRole,
    });
    const [loading, setLoading] = useState(false);
    const [message, setMessage] = useState("");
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
        setMessage("");
        setError("");

        if (formData.name.trim().length < 2) {
            setError("Name must contain at least 2 characters.");
            return;
        }
        if (
            formData.phone_number.trim().length < 10 ||
            formData.phone_number.trim().length > 20
        ) {
            setError("Enter a valid phone number.");
            return;
        }
        if (formData.password.length < 8) {
            setError("Password must contain at least 8 characters.");
            return;
        }
        if (!formData.role) {
            setError("Please choose whether you are a Farmer or Customer.");
            return;
        }

        try {
            setLoading(true);
            const response = await registerUser({
                ...formData,
                name: formData.name.trim(),
                email: formData.email.trim(),
                phone_number: formData.phone_number.trim(),
            });
            setMessage(
                response.message ||
                    "Registration successful. Redirecting to login…"
            );
            setFormData({
                name: "",
                email: "",
                phone_number: "",
                password: "",
                role: "",
            });
            window.setTimeout(() => navigate("/login", { replace: true }), 1200);
        } catch (err) {
            setError(err.message);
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
                <h2 className="auth-title">Create Your Account</h2>
                <p className="auth-subtitle">
                    Join FarmDirect and connect with your local farming community.
                </p>

                <form onSubmit={handleSubmit}>
                    <label className="auth-label" htmlFor="reg-name">Full Name</label>
                    <input
                        id="reg-name"
                        type="text"
                        name="name"
                        placeholder="Enter your full name"
                        value={formData.name}
                        onChange={handleChange}
                        required
                        minLength={2}
                        maxLength={120}
                        className="auth-input"
                    />

                    <label className="auth-label" htmlFor="reg-email">Email Address</label>
                    <input
                        id="reg-email"
                        type="email"
                        name="email"
                        placeholder="Enter your email"
                        value={formData.email}
                        onChange={handleChange}
                        required
                        maxLength={255}
                        className="auth-input"
                    />

                    <label className="auth-label" htmlFor="reg-phone">Phone Number</label>
                    <input
                        id="reg-phone"
                        type="tel"
                        name="phone_number"
                        placeholder="Enter your phone number"
                        value={formData.phone_number}
                        onChange={handleChange}
                        required
                        minLength={10}
                        maxLength={20}
                        className="auth-input"
                    />

                    <label className="auth-label" htmlFor="reg-password">Password</label>
                    <input
                        id="reg-password"
                        type="password"
                        name="password"
                        placeholder="Create a password"
                        value={formData.password}
                        onChange={handleChange}
                        required
                        minLength={8}
                        maxLength={128}
                        className="auth-input"
                    />

                    <label className="auth-label" htmlFor="reg-role">Select Your Role</label>
                    <select
                        id="reg-role"
                        name="role"
                        value={formData.role}
                        onChange={handleChange}
                        required
                        className="auth-input"
                    >
                        <option value="">Select your role</option>
                        <option value="FARMER">Farmer</option>
                        <option value="CUSTOMER">Customer</option>
                    </select>

                    <button
                        type="submit"
                        disabled={loading}
                        className="auth-button"
                    >
                        {loading ? "Creating Account..." : "Register"}
                    </button>
                </form>

                {message && (
                    <p className="auth-message auth-success">{message}</p>
                )}
                {error && (
                    <p className="auth-message auth-error">{error}</p>
                )}

                <p className="auth-footer">
                    Already have an account?{" "}
                    <Link to="/login" className="auth-link">Login here</Link>
                </p>
            </div>
        </div>
    );
}

export default Register;
