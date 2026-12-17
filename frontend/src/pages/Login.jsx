
import { useState } from "react";
import { loginUser } from "../services/authService";

function Login() {

    // Store email and password
    const [formData, setFormData] = useState({
        email: "",
        password: "",
    });

    // Store loading and error messages
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");
    const [message, setMessage] = useState("");

    // Store the access token after successful login
    const [accessToken, setAccessToken] = useState("");

    // Handle input changes
    function handleChange(event) {

        const { name, value } = event.target;

        setFormData((previousData) => ({
            ...previousData,
            [name]: value,
        }));
    }

    // Handle login form submission
    async function handleSubmit(event) {

        event.preventDefault();

        setError("");
        setMessage("");
        setAccessToken("");

        try {

            setLoading(true);

            // Send login details to FastAPI
            const response = await loginUser(formData);

            // Save the JWT access token
            localStorage.setItem(
                "access_token",
                response.access_token
            );

            setAccessToken(response.access_token);

            setMessage("Login successful!");

            // Clear password from the form
            setFormData({
                email: "",
                password: "",
            });

        } catch (err) {

            setError(err.message);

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

                {message && (
                    <p style={styles.success}>
                        {message}
                    </p>
                )}

                {error && (
                    <p style={styles.error}>
                        {error}
                    </p>
                )}

                {accessToken && (
                    <p style={styles.tokenMessage}>
                        Authentication token received and saved.
                    </p>
                )}

            </div>

        </div>
    );
}


// Login page styling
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

    success: {
        color: "#218838",
        backgroundColor: "#e8f5e9",
        padding: "12px",
        borderRadius: "6px",
        marginTop: "15px",
    },

    error: {
        color: "#dc3545",
        backgroundColor: "#fce8e8",
        padding: "12px",
        borderRadius: "6px",
        marginTop: "15px",
    },

    tokenMessage: {
        color: "#287a36",
        fontSize: "13px",
        textAlign: "center",
    },
};

export default Login;
