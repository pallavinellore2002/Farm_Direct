
import { useState } from "react";
import { registerUser } from "../services/authService";

function Register() {

    // Store the registration form values
    const [formData, setFormData] = useState({
        name: "",
        email: "",
        phone_number: "",
        password: "",
        role: "CUSTOMER",
    });

    // Store loading, success and error messages
    const [loading, setLoading] = useState(false);
    const [message, setMessage] = useState("");
    const [error, setError] = useState("");

    // Handle changes in input fields
    function handleChange(event) {

        const { name, value } = event.target;

        setFormData((previousData) => ({
            ...previousData,
            [name]: value,
        }));
    }

    // Handle form submission
    async function handleSubmit(event) {

        event.preventDefault();

        setMessage("");
        setError("");

        // Basic frontend validation
        if (formData.name.trim().length < 2) {
            setError("Name must contain at least 2 characters.");
            return;
        }

        if (formData.phone_number.length < 10 ||
            formData.phone_number.length > 20) {
            setError("Enter a valid phone number.");
            return;
        }

        if (formData.password.length < 8) {
            setError("Password must contain at least 8 characters.");
            return;
        }

        try {

            setLoading(true);

            // Send registration details to FastAPI
            const response = await registerUser(formData);

            setMessage(response.message);

            // Clear the form after successful registration
            setFormData({
                name: "",
                email: "",
                phone_number: "",
                password: "",
                role: "CUSTOMER",
            });

        } catch (err) {

            // Display the error returned by FastAPI
            setError(err.message);

        } finally {

            setLoading(false);
        }
    }

    return (
        <div style={styles.container}>

            <div style={styles.card}>

                <h1 style={styles.heading}>FarmDirect</h1>

                <h2 style={styles.title}>Create Your Account</h2>

                <p style={styles.subtitle}>
                    Join FarmDirect and connect with local farmers.
                </p>

                <form onSubmit={handleSubmit}>

                    <label style={styles.label}>Full Name</label>

                    <input
                        type="text"
                        name="name"
                        placeholder="Enter your full name"
                        value={formData.name}
                        onChange={handleChange}
                        required
                        minLength={2}
                        maxLength={120}
                        style={styles.input}
                    />

                    <label style={styles.label}>Email Address</label>

                    <input
                        type="email"
                        name="email"
                        placeholder="Enter your email"
                        value={formData.email}
                        onChange={handleChange}
                        required
                        maxLength={255}
                        style={styles.input}
                    />

                    <label style={styles.label}>Phone Number</label>

                    <input
                        type="tel"
                        name="phone_number"
                        placeholder="Enter your phone number"
                        value={formData.phone_number}
                        onChange={handleChange}
                        required
                        minLength={10}
                        maxLength={20}
                        style={styles.input}
                    />

                    <label style={styles.label}>Password</label>

                    <input
                        type="password"
                        name="password"
                        placeholder="Create a password"
                        value={formData.password}
                        onChange={handleChange}
                        required
                        minLength={8}
                        maxLength={128}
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
                        {loading ? "Creating Account..." : "Register"}
                    </button>

                </form>

                {message && (
                    <p style={styles.success}>{message}</p>
                )}

                {error && (
                    <p style={styles.error}>{error}</p>
                )}

                <p style={styles.footer}>
                    Already have an account? Login functionality
                    will be available in the next step.
                </p>

            </div>

        </div>
    );
}


// Page styling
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
        marginBottom: "7px",
        marginTop: "15px",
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

    footer: {
        textAlign: "center",
        fontSize: "13px",
        color: "#777777",
        marginTop: "20px",
    },
};

export default Register;
