
import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import {
    loginUser,
    getCurrentUser,
} from "../services/authService";

function Login() {
    const navigate = useNavigate();

    // Store the login form values.
    const [formData, setFormData] = useState({
        email: "",
        password: "",
    });

    // Store loading and error messages.
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");

    // Handle changes in the input fields.
    function handleChange(event) {
        const { name, value } = event.target;

        setFormData((previousData) => ({
            ...previousData,
            [name]: value,
        }));
    }

    // Handle login form submission.
    async function handleSubmit(event) {
        event.preventDefault();

        setError("");

        try {
            setLoading(true);

            // Step 1: Send email and password to FastAPI.
            const loginResponse = await loginUser(formData);

            // Step 2: Get the JWT access token.
            const accessToken = loginResponse.access_token;

            // Step 3: Save the token for authenticated API requests.
            localStorage.setItem("access_token", accessToken);

            // Step 4: Ask the backend for the logged-in user's details.
            const currentUser = await getCurrentUser(accessToken);

            // Step 5: Redirect according to the role returned by the backend.
            if (currentUser.role === "FARMER") {
                navigate("/farmer/dashboard", { replace: true });
            } else if (currentUser.role === "CUSTOMER") {
                navigate("/customer/dashboard", { replace: true });
            } else {
                throw new Error("Your account has an unsupported user role.");
            }

        } catch (err) {
            // Remove the token if login or user-detail retrieval fails.
            localStorage.removeItem("access_token");

            setError(err.message || "Unable to login. Please try again.");
        } finally {
            setLoading(false);
        }
    }

    return (
        <div style={styles.container}>
            <div style={styles.card}>
                <h1 style={styles.heading}>FarmDirect</h1>

                <h2 style={styles.title}>Welcome Back!</h2>

                <p style={styles.subtitle}>
                    Login to your FarmDirect account.
                </p>

                <form onSubmit={handleSubmit}>
                    <label style={styles.label}>
                        Email Address
                    </label>

                    <input
                        type="email"
                        name="email"
                        placeholder="Enter your email"
                        value={formData.email}
                        onChange={handleChange}
                        required
                        style={styles.input}
                    />

                    <label style={styles.label}>
                        Password
                    </label>

                    <input
                        type="password"
                        name="password"
                        placeholder="Enter your password"
                        value={formData.password}
                        onChange={handleChange}
                        required
                        minLength={8}
                        style={styles.input}
                    />

                    <button
                        type="submit"
                        disabled={loading}
                        style={{
                            ...styles.button,
                            opacity: loading ? 0.7 : 1,
                        }}
                    >
                        {loading ? "Logging in..." : "Login"}
                    </button>
                </form>

                {error && (
                    <p style={styles.error}>
                        {error}
                    </p>
                )}

                <p style={styles.footer}>
                    Don't have an account?{" "}
                    <Link to="/register" style={styles.link}>
                        Register here
                    </Link>
                </p>
            </div>
        </div>
    );
}


// Login page styling.
const styles = {
    container: {
        minHeight: "100vh",
        display: "flex",
        justifyContent: "center",
        alignItems: "center",
        backgroundColor: "#f3f7f0",
        fontFamily: "Arial, sans-serif",
        padding: "20px",
    },

    card: {
        width: "100%",
        maxWidth: "430px",
        backgroundColor: "#ffffff",
        padding: "35px",
        borderRadius: "12px",
        boxShadow: "0 4px 15px rgba(0,0,0,0.1)",
    },

    heading: {
        textAlign: "center",
        color: "#287a36",
        marginBottom: "20px",
    },

    title: {
        textAlign: "center",
        color: "#333333",
    },

    subtitle: {
        textAlign: "center",
        color: "#777777",
        marginBottom: "25px",
    },

    label: {
        display: "block",
        marginTop: "15px",
        marginBottom: "7px",
        fontWeight: "bold",
        color: "#333333",
    },

    input: {
        width: "100%",
        padding: "12px",
        border: "1px solid #cccccc",
        borderRadius: "6px",
        boxSizing: "border-box",
        fontSize: "14px",
    },

    button: {
        width: "100%",
        padding: "13px",
        marginTop: "25px",
        backgroundColor: "#287a36",
        color: "#ffffff",
        border: "none",
        borderRadius: "6px",
        fontSize: "16px",
        fontWeight: "bold",
        cursor: "pointer",
    },

    error: {
        color: "#dc3545",
        backgroundColor: "#fce8e8",
        padding: "12px",
        borderRadius: "6px",
        marginTop: "15px",
    },

    footer: {
        textAlign: "center",
        fontSize: "13px",
        color: "#777777",
        marginTop: "20px",
    },

    link: {
        color: "#287a36",
        fontWeight: "bold",
        textDecoration: "none",
    },
};

export default Login;
