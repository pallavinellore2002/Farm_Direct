
import { useEffect, useRef, useState } from "react";

function VerifyEmail() {
    const [status, setStatus] = useState("loading");
    const [message, setMessage] = useState(
        "Verifying your email address..."
    );

    // Prevent duplicate verification requests in React StrictMode
    const requestStarted = useRef(false);

    useEffect(() => {
        // Avoid sending the same request twice
        if (requestStarted.current) {
            return;
        }

        requestStarted.current = true;

        // Read the token from the URL
        const urlParams = new URLSearchParams(window.location.search);
        const token = urlParams.get("token");

        // Check whether the URL contains a token
        if (!token) {
            setStatus("error");
            setMessage("Verification token is missing.");
            return;
        }

        // Send the token to the FastAPI backend
        const verifyEmail = async () => {
            try {
                const response = await fetch(
                    "http://127.0.0.1:8000/api/v1/auth/verify-email",
                    {
                        method: "POST",
                        headers: {
                            "Content-Type": "application/json",
                        },
                        body: JSON.stringify({
                            token: token,
                        }),
                    }
                );

                const data = await response.json();

                if (!response.ok) {
                    throw new Error(
                        data.detail || "Email verification failed."
                    );
                }

                setStatus("success");
                setMessage(data.message);

            } catch (error) {
                setStatus("error");
                setMessage(error.message);
            }
        };

        verifyEmail();

    }, []);

    return (
        <div style={styles.container}>
            <div style={styles.card}>

                <h1 style={styles.heading}>
                    FarmDirect
                </h1>

                {status === "loading" && (
                    <>
                        <h2>Verifying Your Email</h2>
                        <p>{message}</p>
                    </>
                )}

                {status === "success" && (
                    <>
                        <div style={styles.successIcon}>✓</div>
                        <h2>Email Verified Successfully!</h2>
                        <p>{message}</p>
                        <p>
                            Your FarmDirect account is now verified.
                            You can proceed to log in.
                        </p>
                    </>
                )}

                {status === "error" && (
                    <>
                        <div style={styles.errorIcon}>!</div>
                        <h2>Email Verification Failed</h2>
                        <p>{message}</p>
                        <p>
                            Please check your verification link
                            or request a new verification email.
                        </p>
                    </>
                )}

            </div>
        </div>
    );
}

// Basic page styling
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
        backgroundColor: "#ffffff",
        padding: "40px",
        borderRadius: "12px",
        textAlign: "center",
        maxWidth: "450px",
        width: "100%",
        boxShadow: "0 4px 15px rgba(0,0,0,0.1)",
    },

    heading: {
        color: "#287a36",
        marginBottom: "25px",
    },

    successIcon: {
        fontSize: "48px",
        color: "#28a745",
        marginBottom: "15px",
    },

    errorIcon: {
        fontSize: "48px",
        color: "#dc3545",
        marginBottom: "15px",
    },
};

export default VerifyEmail;
