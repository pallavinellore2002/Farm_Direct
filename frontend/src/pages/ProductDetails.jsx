import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useCart } from "../context/CartContext";
import { api, imageUrl } from "../services/api";
import "./ProductDetails.css";

function ProductDetails() {
    const { productId } = useParams();
    const { addToCart } = useCart();
    const [product, setProduct] = useState(null);
    const [quantity, setQuantity] = useState(1);
    const [error, setError] = useState("");

    useEffect(() => { api(`/customer/products/${productId}`).then(setProduct).catch((err) => setError(err.message)); }, [productId]);
    if (error && !product) return <div className="product-not-found"><h2>{error}</h2><Link to="/customer/dashboard">Back to Products</Link></div>;
    if (!product) return <div className="product-not-found">Loading product…</div>;
    const totalPrice = product.price_per_kg * quantity;
    const changeQuantity = (next) => setQuantity(Math.max(1, Math.min(Number(product.available_quantity_kg), next)));
    const handleAddToCart = () => {
        setError(addToCart(product, quantity) ? `${product.product_name} added to cart.` : "Unable to add this quantity. Please check the current stock.");
    };
    return <div className="product-details-page">
        <Link to="/customer/dashboard" className="back-link">← Back to Products</Link>
        <div className="product-details-container">
            <div className="product-details-image"><img src={imageUrl(product.image_url)} alt={product.product_name} /></div>
            <div className="product-details-info">
                <p className="detail-category">{product.category}</p><h1>{product.product_name}</h1>
                <p className="detail-description">{product.description || "Fresh local produce."}</p>
                <p className="detail-farmer">Farmer: {product.farmer_name}</p>
                <h2 className="detail-price">₹{product.price_per_kg} / kg</h2>
                <p className="detail-stock">Available stock: {product.available_quantity_kg} kg</p>
                <div className="quantity-section"><label>Select Quantity (kg)</label><div><button onClick={() => changeQuantity(quantity - 1)} disabled={quantity <= 1}>−</button><input type="number" min="1" max={product.available_quantity_kg} value={quantity} onChange={(event) => changeQuantity(Number(event.target.value) || 1)} /><button onClick={() => changeQuantity(quantity + 1)} disabled={quantity >= product.available_quantity_kg}>+</button></div></div>
                <div className="total-price">Total Price: ₹{totalPrice.toFixed(2)}</div>
                <button className="add-cart-btn" onClick={handleAddToCart}>Add to Cart</button>
                {error && <p>{error}</p>}
            </div>
        </div>
    </div>;
}

export default ProductDetails;
