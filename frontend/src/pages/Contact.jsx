import { useState } from "react";
import PublicNavbar from "../components/PublicNavbar";
import Footer from "../components/Footer";
import { api } from "../services/api";
import "../components/InfoPage.css";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function Contact() {
    const [formData, setFormData] = useState({
        name: "",
        email: "",
        subject: "",
        message: "",
    });
    const [errors, setErrors] = useState({});
    const [status, setStatus] = useState({ type: "", message: "" });
    const [loading, setLoading] = useState(false);

    const handleChange = (event) => {
        const { name, value } = event.target;
        setFormData((previous) => ({ ...previous, [name]: value }));
        setStatus({ type: "", message: "" });
    };

    const validate = () => {
        const nextErrors = {};
        if (formData.name.trim().length < 2) nextErrors.name = "Please enter your name (at least 2 characters).";
        if (!EMAIL_REGEX.test(formData.email.trim())) nextErrors.email = "Please enter a valid email address.";
        if (formData.subject.trim().length < 3) nextErrors.subject = "Please enter a subject (at least 3 characters).";
        if (formData.message.trim().length < 10) nextErrors.message = "Please enter a message (at least 10 characters).";
        setErrors(nextErrors);
        return Object.keys(nextErrors).length === 0;
    };

    const handleSubmit = async (event) => {
        event.preventDefault();
        if (loading) return; // prevent duplicate submissions
        if (!validate()) {
            setStatus({ type: "error", message: "Please correct the highlighted fields and try again." });
            return;
        }
        setLoading(true);
        setStatus({ type: "", message: "" });
        try {
            const data = await api("/contact/support", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    name: formData.name.trim(),
                    email: formData.email.trim(),
                    subject: formData.subject.trim(),
                    message: formData.message.trim(),
                }),
            });
            if (data && data.delivered) {
                setStatus({ type: "success", message: data.message || "Thank you! Your message has been sent." });
            } else {
                setStatus({ type: "error", message: (data && data.message) || "Your message could not be delivered. Please try again later." });
            }
            setFormData({ name: "", email: "", subject: "", message: "" });
        } catch (error) {
            setStatus({ type: "error", message: error.message || "Unable to send your message. Please try again later." });
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="info-page">
            <PublicNavbar />

            <main className="info-content">
                <div className="info-hero">
                    <h1>Contact Support</h1>
                    <p>
                        Send us a message with your name, email, subject and details. Our team will
                        use this to follow up once a live support channel is available.
                    </p>
                </div>

                <div className="contact-layout">
                    <form className="info-card contact-form" onSubmit={handleSubmit} noValidate>
                        <label className="info-label" htmlFor="contact-name">
                            Name
                        </label>
                        <input
                            id="contact-name"
                            className={`info-input${errors.name ? " invalid" : ""}`}
                            type="text"
                            name="name"
                            value={formData.name}
                            onChange={handleChange}
                            placeholder="Your full name"
                            autoComplete="name"
                        />
                        {errors.name && <span className="field-error">{errors.name}</span>}

                        <label className="info-label" htmlFor="contact-email">
                            Email
                        </label>
                        <input
                            id="contact-email"
                            className={`info-input${errors.email ? " invalid" : ""}`}
                            type="email"
                            name="email"
                            value={formData.email}
                            onChange={handleChange}
                            placeholder="you@example.com"
                            autoComplete="email"
                        />
                        {errors.email && <span className="field-error">{errors.email}</span>}

                        <label className="info-label" htmlFor="contact-subject">
                            Subject
                        </label>
                        <input
                            id="contact-subject"
                            className={`info-input${errors.subject ? " invalid" : ""}`}
                            type="text"
                            name="subject"
                            value={formData.subject}
                            onChange={handleChange}
                            placeholder="How can we help?"
                        />
                        {errors.subject && <span className="field-error">{errors.subject}</span>}

                        <label className="info-label" htmlFor="contact-message">
                            Message
                        </label>
                        <textarea
                            id="contact-message"
                            className={`info-textarea${errors.message ? " invalid" : ""}`}
                            name="message"
                            value={formData.message}
                            onChange={handleChange}
                            placeholder="Write your message here..."
                        />
                        {errors.message && <span className="field-error">{errors.message}</span>}

                        <div className="form-actions">
                            <button type="submit" className="primary-btn" disabled={loading}>
                                {loading ? "Sending..." : "Send Message"}
                            </button>
                            <button
                                type="button"
                                className="cancel-btn"
                                disabled={loading}
                                onClick={() => {
                                    setFormData({ name: "", email: "", subject: "", message: "" });
                                    setErrors({});
                                    setStatus({ type: "", message: "" });
                                }}
                            >
                                Clear
                            </button>
                        </div>

                        {status.message && (
                            <div className={`form-message ${status.type}`} role="status" aria-live="polite">
                                {status.message}
                            </div>
                        )}
                    </form>

                    <aside className="contact-info-card">
                        <h2>Support contact</h2>
                        <p>
                            <strong>Email:</strong> support@example.com (placeholder — replace with
                            the verified support address)
                        </p>
                        <p>
                            <strong>Phone:</strong> Not available (no verified number configured)
                        </p>
                        <p>
                            <strong>Address:</strong> Not available (no verified address configured)
                        </p>
                        <p className="placeholder-note">
                            No telephone number or business address has been verified in the
                            project configuration, so those remain placeholders. Messages submitted
                            here are delivered by the backend support endpoint when email delivery
                            is available; if delivery is unavailable you will be shown an honest
                            error instead of a false confirmation.
                        </p>
                    </aside>
                </div>
            </main>

            <Footer />
        </div>
    );
}
