import { useState } from "react";
import PublicNavbar from "../components/PublicNavbar";
import Footer from "../components/Footer";
import "../components/InfoPage.css";

const FAQS = [
    {
        question: "What is FarmDirect?",
        answer: (
            <p>
                FarmDirect is a platform that connects local farmers directly with
                customers. Farmers can list agricultural products, manage stock and
                orders, while customers can browse, purchase and track fresh produce
                from nearby farms.
            </p>
        ),
    },
    {
        question: "How can customers register?",
        answer: (
            <p>
                Click <strong>Register</strong> on the homepage and complete the form with
                your name, email, phone number and password. Choose <strong>Customer</strong> as
                your role. After registering, you can log in to start shopping.
            </p>
        ),
    },
    {
        question: "How can farmers register?",
        answer: (
            <p>
                Click <strong>Register</strong> and choose <strong>Farmer</strong> as your role.
                Complete the registration form with your details. Once your farmer account is
                active, you can log in to add products, manage stock and handle customer orders.
            </p>
        ),
    },
    {
        question: "How can customers purchase products?",
        answer: (
            <p>
                Browse products on the <strong>Products</strong> page (or the customer dashboard),
                select a quantity and click <strong>Add to Cart</strong>. When you are ready, go to
                your cart, review the items and proceed to checkout with your delivery details.
            </p>
        ),
    },
    {
        question: "How can farmers add and manage products?",
        answer: (
            <p>
                Log in to your farmer dashboard and open <strong>Add Product</strong> to upload an
                image, choose a category, and enter the product name, description, price per kg
                and available quantity. From <strong>My Products</strong> you can edit products,
                increase or decrease stock, mark them available/unavailable, or delete them.
            </p>
        ),
    },
    {
        question: "How does order acceptance work?",
        answer: (
            <p>
                When a customer places an order, the order appears to the farmer as{" "}
                <strong>pending review</strong>. The farmer can <strong>accept</strong> or{" "}
                <strong>reject</strong> the order. Stock is only deducted when the farmer accepts
                the eligible items. Customers can view their order status in{" "}
                <strong>My Orders</strong>.
            </p>
        ),
    },
    {
        question: "What happens when a farmer changes a product price?",
        answer: (
            <p>
                If a farmer proposes a new price for an item on an order, the customer can see the
                original quoted price and the proposed price and must either <strong>confirm</strong> or{" "}
                <strong>decline</strong> the proposal. Confirming saves the proposed price as the final
                price; declining cancels only that item. Other items in the order continue to be
                processed. The farmer must still accept the eligible items.
            </p>
        ),
    },
    {
        question: "How can customers track their orders?",
        answer: (
            <p>
                Log in and open <strong>My Orders</strong> to see each order's status and its items.
                The status reflects the current stage (for example, awaiting farmer review, awaiting
                price confirmation, accepted, or completed).
            </p>
        ),
    },
    {
        question: "How can users contact support?",
        answer: (
            <p>
                Use the <strong>Contact Support</strong> page to send a message with your name, email,
                subject and details. Please note that this form is a demonstration and there is no
                live backend endpoint connected yet, so messages are not delivered. For urgent help,
                use the contact details listed on the Contact page.
            </p>
        ),
    },
];

export default function Help() {
    const [openIndex, setOpenIndex] = useState(0);

    const toggle = (index) => {
        setOpenIndex((current) => (current === index ? -1 : index));
    };

    return (
        <div className="info-page">
            <PublicNavbar />

            <main className="info-content">
                <div className="info-hero">
                    <h1>Help &amp; FAQ</h1>
                    <p>
                        Find answers to common questions about using FarmDirect as a customer or
                        a farmer. If you need more help, reach out through the Contact Support page.
                    </p>
                </div>

                <div className="info-card">
                    <div className="accordion">
                        {FAQS.map((faq, index) => {
                            const isOpen = openIndex === index;
                            return (
                                <div
                                    className={`accordion-item${isOpen ? " is-open" : ""}`}
                                    key={faq.question}
                                >
                                    <button
                                        type="button"
                                        className="accordion-question"
                                        onClick={() => toggle(index)}
                                        aria-expanded={isOpen}
                                        aria-controls={`faq-answer-${index}`}
                                        id={`faq-question-${index}`}
                                    >
                                        <span>{faq.question}</span>
                                        <span className="accordion-icon" aria-hidden="true">
                                            +
                                        </span>
                                    </button>
                                    <div
                                        className="accordion-answer"
                                        id={`faq-answer-${index}`}
                                        role="region"
                                        aria-labelledby={`faq-question-${index}`}
                                        hidden={!isOpen}
                                    >
                                        {faq.answer}
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </div>
            </main>

            <Footer />
        </div>
    );
}
