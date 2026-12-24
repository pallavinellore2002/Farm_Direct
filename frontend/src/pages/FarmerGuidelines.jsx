import PublicNavbar from "../components/PublicNavbar";
import Footer from "../components/Footer";
import "../components/InfoPage.css";

const GUIDELINES = [
    {
        title: "Farmer account registration",
        body: "Register with your name, email, phone number and a strong password, and choose the Farmer role. Complete any verification step your account requires before managing products and orders.",
    },
    {
        title: "Adding products",
        body: "Open Add Product and enter the product name, category, description, price per kg and available quantity. Upload a clear, representative image so customers can identify what they are buying.",
    },
    {
        title: "Uploading clear product images",
        body: "Use well-lit, high-resolution photos that show the product accurately. Avoid heavy filters or misleading edits. Supported formats are JPG, PNG, GIF and WEBP, up to 5 MB per image.",
    },
    {
        title: "Entering accurate prices per kg",
        body: "Set the price per kg in the local currency. Prices must be positive. Accurate pricing helps customers trust your listings and reduces disputes during order price-change proposals.",
    },
    {
        title: "Maintaining correct available stock",
        body: "Keep the available quantity up to date. Increase stock when you receive more and decrease it when you sell. Inaccurate stock can lead to orders that cannot be fulfilled.",
    },
    {
        title: "Updating product prices and quantities",
        body: "Edit products from My Products to correct prices or quantities. Note that changing a product's price affects future orders; existing orders keep their quoted prices unless a per-item price-change proposal is used.",
    },
    {
        title: "Managing customer orders",
        body: "Check the Orders section regularly. Review each order's items and delivery details, then accept or reject it. Accepting eligible items deducts stock; rejecting an order marks its pending items as rejected.",
    },
    {
        title: "Handling price-change proposals",
        body: "If a customer order needs a price adjustment, propose a new price for the specific item and optionally provide a reason. The customer can then confirm or decline the proposal. Declining cancels only that item; other eligible items continue processing.",
    },
    {
        title: "Accepting and rejecting orders",
        body: "Accept an order only when you can fulfill its eligible items — stock is re-checked before acceptance. Reject an order when you cannot fulfil it. Customers are notified through the order status in My Orders.",
    },
    {
        title: "Cancelling accepted items according to FarmDirect rules",
        body: "Farmers can cancel accepted items through the allowed cancellation workflow, which returns the item quantity to stock. Customers cannot cancel accepted items; if something goes wrong, contact support instead.",
    },
    {
        title: "Maintaining accurate product information and professional communication",
        body: "Keep product details, images and prices current, and respond to customers and price-change proposals promptly and professionally. Clear communication reduces misunderstandings and cancellations.",
    },
];

export default function FarmerGuidelines() {
    return (
        <div className="info-page">
            <PublicNavbar />

            <main className="info-content">
                <div className="info-hero">
                    <h1>Guidelines for Farmers</h1>
                    <p>
                        Follow these guidelines to run your FarmDirect store smoothly — from
                        listing products and maintaining stock to handling orders and price-change
                        proposals.
                    </p>
                </div>

                <div className="info-card">
                    {GUIDELINES.map((item, index) => (
                        <section className="info-section" key={item.title}>
                            <h2>
                                <span className="section-icon" aria-hidden="true">
                                    {index + 1}.
                                </span>
                                {item.title}
                            </h2>
                            <p>{item.body}</p>
                        </section>
                    ))}
                </div>
            </main>

            <Footer />
        </div>
    );
}
