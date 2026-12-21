import { Link } from "react-router-dom";

export default function ProductCard({ product, onAddToCart }) {
    const image = product.image_url
        ? `http://127.0.0.1:8000${product.image_url}`
        : "https://placehold.co/400x300/e7f2e3/287a36?text=FarmDirect";

    return (
        <article className="product-card">
            <img className="product-image" src={image} alt={product.product_name} />
            <div className="product-info">
                <p className="category">{product.category}</p>
                <h3 className="product-name">{product.product_name}</h3>
                <p className="farmer-name">
                    {product.farmer_name ? `Farmer: ${product.farmer_name}` : "Local Farm"}
                </p>
                <p className="product-price">₹{product.price_per_kg} / kg</p>
                <p className="product-stock">
                    {product.available_quantity_kg} kg available
                </p>
                <div className="product-actions">
                    <Link to={`/products/${product.id}`} className="view-details-btn">
                        View Details
                    </Link>
                    <button
                        className="add-to-cart-btn"
                        onClick={() => onAddToCart(product)}
                    >
                        Add to Cart
                    </button>
                </div>
            </div>
        </article>
    );
}
