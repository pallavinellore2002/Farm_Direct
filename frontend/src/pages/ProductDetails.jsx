import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useCart } from "../context/CartContext";
import { api } from "../services/api";
import CustomerNavbar from "../components/CustomerNavbar";
import QuantitySelector from "../components/QuantitySelector";
import ToastNotification from "../components/ToastNotification";
import CustomerFooter from "../components/CustomerFooter";
import "./ProductDetails.css";

function ProductDetails() {
    const { productId } = useParams();
    const { addToCart } = useCart();
    const [product, setProduct] = useState(null);
    const [quantity, setQuantity] = useState(1);
    const [error, setError] = useState("");
    const [toast, setToast] = useState(null);
    const [user, setUser] = useState(null);

    useEffect(() => {
        api(`/customer/products/${productId}`)
            .then(setProduct)
            .catch((err) => setError(err.message));
        api("/auth/me")
            .then(setUser)
            .catch(() => setUser(null));
    }, [productId]);

    useEffect(() => {
        if (!toast) return;
        const timer =
            toast.type === "success"
                ? setTimeout(() => setToast(null), 3000)
                : setTimeout(() => setToast(null), 4000);
        return () => clearTimeout(timer);
    }, [toast]);

    if (error && !product) {
        return (
            <div className="product-details-page">
                <CustomerNavbar user={user} />
                <div className="product-not-found">
                    <h2>{error}</h2>
                    <Link to="/customer/dashboard">Back to Products</Link>
                </div>
                <CustomerFooter />
            </div>
        );
    }
    if (!product) {
        return (
            <div className="product-details-page">
                <CustomerNavbar user={user} />
                <div className="product-not-found">Loading product…</div>
                <CustomerFooter />
            </div>
        );
    }

    const totalPrice = product.price_per_kg * quantity;
    const maxQuantity = Number(product.available_quantity_kg);

    const handleAddToCart = () => {
        const success = addToCart(product, quantity);
        if (success) {
            setToast({
                type: "success",
                message: `${product.product_name} added to cart successfully!`,
            });
        } else {
            setToast({
                type: "error",
                message: "Unable to add this quantity. Please check the current stock.",
            });
        }
    };

    return (
        <div className="product-details-page">
            <CustomerNavbar user={user} />
            <ToastNotification toast={toast} />

            <div className="product-details-container">
                <div className="product-details-image">
                    <img
                        src={product.image_url ? `http://127.0.0.1:8000${product.image_url}` : "https://placehold.co/600x400/e7f2e3/287a36?text=FarmDirect"}
                        alt={product.product_name}
                    />
                </div>
                <div className="product-details-info">
                    <p className="detail-category">{product.category}</p>
                    <h1>{product.product_name}</h1>
                    <p className="detail-description">
                        {product.description || "Fresh local produce."}
                    </p>
                    <p className="detail-farmer">
                        Farmer: {product.farmer_name}
                    </p>
                    <h2 className="detail-price">
                        ₹{product.price_per_kg} / kg
                    </h2>
                    <p className="detail-stock">
                        Available stock: {product.available_quantity_kg} kg
                    </p>

                    <div className="quantity-section">
                        <div className="qty-header">
                            <label>Select Quantity (kg)</label>
                            <span>Max: {maxQuantity} kg</span>
                        </div>
                        <QuantitySelector
                            quantity={quantity}
                            maxQuantity={maxQuantity}
                            onChange={(next) => setQuantity(next)}
                        />
                        <div className="total-price">
                            Total Price: ₹{totalPrice.toFixed(2)}
                        </div>
                        <button className="add-cart-btn" onClick={handleAddToCart}>
                            Add to Cart
                        </button>
                    </div>
                </div>
            </div>

            <CustomerFooter />
        </div>
    );
}

export default ProductDetails;
