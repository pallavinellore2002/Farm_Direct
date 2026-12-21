
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useCart } from "../context/CartContext";
import { api, imageUrl } from "../services/api";

import "./Products.css";

function Products() {

    const [products, setProducts] = useState([]);
    const [categories, setCategories] = useState([]);
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(true);

    const [searchTerm, setSearchTerm] = useState("");

    const [selectedCategory, setSelectedCategory] = useState("");

    useEffect(() => {
        const params = new URLSearchParams();
        if (searchTerm.trim()) params.set("search", searchTerm.trim());
        if (selectedCategory) params.set("category_id", selectedCategory);
        api(`/customer/products?${params}`)
            .then(setProducts)
            .catch((requestError) => setError(requestError.message))
            .finally(() => setLoading(false));
    }, [searchTerm, selectedCategory]);

    useEffect(() => { api("/customer/categories").then(setCategories).catch(() => {}); }, []);

    const { addToCart, cartCount } = useCart();
    const addProduct = (product) => {
        if (!addToCart(product, 1)) setError("This quantity is no longer available.");
    };

    return (
        <div className="products-page">

            {/* Cart Navigation */}
            <div className="cart-navigation">
                <Link to="/cart">
                    View Cart ({cartCount} kg)
                </Link>
                <Link to="/customer/orders">My Orders</Link>
            </div>

            {/* Page Header */}
            <header className="products-header">

                <h1>Explore Fresh Products</h1>

                <p>
                    Discover fresh agricultural products directly
                    from local farmers.
                </p>

            </header>

            {/* Search and Category Filter */}
            <div className="products-controls">

                <input
                    type="text"
                    placeholder="Search for products..."
                    value={searchTerm}
                    onChange={(event) =>
                        setSearchTerm(event.target.value)
                    }
                />

                <select
                    value={selectedCategory}
                    onChange={(event) =>
                        setSelectedCategory(event.target.value)
                    }
                >
                    <option value="">All Categories</option>
                    {categories.map((category) => <option value={category.id} key={category.id}>{category.name}</option>)}
                </select>

            </div>

            {/* Products Grid */}
            <div className="products-grid">

                {loading ? <p className="no-products">Loading fresh produce…</p> : error ? <p className="no-products">{error}</p> : products.length > 0 ? (

                    products.map((product) => (

                        <div
                            className="product-card"
                            key={product.id}
                        >

                            <img
                                src={imageUrl(product.image_url)}
                                alt={product.product_name}
                            />

                            <div className="product-info">

                                <p>{product.category}</p>
                                <h3>{product.product_name}</h3>

                                <p className="farmer-name">
                                    Farmer: {product.farmer_name}
                                </p>

                                <p className="product-price">
                                    ₹{product.price_per_kg} / kg
                                </p>

                                <p className="product-quantity">
                                    Available: {product.available_quantity_kg} kg
                                </p>

                                <Link
                                    to={`/products/${product.id}`}
                                    className="view-details-btn"
                                >
                                    View Details
                                </Link>
                                <button className="view-details-btn" onClick={() => addProduct(product)}>Add to Cart</button>

                            </div>

                        </div>

                    ))

                ) : (

                    <p className="no-products">
                        No products found.
                    </p>

                )}

            </div>

        </div>
    );
}

export default Products;
