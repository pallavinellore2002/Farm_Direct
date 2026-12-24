import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useCart } from "../context/CartContext";
import { api } from "../services/api";
import CustomerNavbar from "../components/CustomerNavbar";
import ProductCard from "../components/ProductCard";
import ProductSearch from "../components/ProductSearch";
import CategoryFilter from "../components/CategoryFilter";
import ToastNotification from "../components/ToastNotification";
import CustomerFooter from "../components/CustomerFooter";
import "./Products.css";

function Products() {
    const [products, setProducts] = useState([]);
    const [categories, setCategories] = useState([]);
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState(
        new URLSearchParams(window.location.search).get("search") || ""
    );
    const [selectedCategory, setSelectedCategory] = useState("");
    const [user, setUser] = useState(null);
    const [toast, setToast] = useState(null);
    const navigate = useNavigate();
    const { addToCart } = useCart();

    useEffect(() => {
        const params = new URLSearchParams();
        if (searchTerm.trim()) params.set("search", searchTerm.trim());
        if (selectedCategory) params.set("category_id", selectedCategory);
        api(`/customer/products?${params}`)
            .then(setProducts)
            .catch((requestError) => setError(requestError.message))
            .finally(() => setLoading(false));
    }, [searchTerm, selectedCategory]);

    useEffect(() => {
        api("/customer/categories").then(setCategories).catch(() => {});
    }, []);

    useEffect(() => {
        api("/auth/me")
            .then((me) => setUser(me))
            .catch(() => setUser(null));
    }, []);

    useEffect(() => {
        if (!toast) return;
        const timer =
            toast.type === "success"
                ? setTimeout(() => setToast(null), 3000)
                : setTimeout(() => setToast(null), 4000);
        return () => clearTimeout(timer);
    }, [toast]);

    const handleSearch = () => {
        const search = searchTerm.trim();
        navigate(
            search
                ? `/customer/dashboard?search=${encodeURIComponent(search)}`
                : "/customer/dashboard"
        );
    };

    const addProduct = (product) => {
        const success = addToCart(product, 1);
        if (success) {
            setToast({
                type: "success",
                message: `${product.product_name} added to cart successfully!`,
            });
        } else {
            setToast({
                type: "error",
                message: `Could not add ${product.product_name} — stock unavailable or quantity limit reached.`,
            });
        }
    };

    return (
        <div className="products-page">
            <CustomerNavbar user={user} />
            <ToastNotification toast={toast} />

            <header className="products-header">
                <h1>Explore Fresh Products</h1>
                <p>
                    Discover fresh agricultural products directly from local farmers.
                </p>
            </header>

            <div className="products-controls">
                <ProductSearch
                    value={searchTerm}
                    onChange={setSearchTerm}
                    onSearch={handleSearch}
                />
                <CategoryFilter
                    categories={categories}
                    value={selectedCategory}
                    onChange={(e) => setSelectedCategory(e.target.value)}
                />
            </div>

            <div className="products-grid">
                {loading ? (
                    <p className="no-products">Loading fresh produce…</p>
                ) : error ? (
                    <p className="no-products">{error}</p>
                ) : products.length > 0 ? (
                    products.map((product) => (
                        <ProductCard
                            key={product.id}
                            product={product}
                            onAddToCart={addProduct}
                        />
                    ))
                ) : (
                    <p className="no-products">No products found.</p>
                )}
            </div>

            <CustomerFooter />
        </div>
    );
}

export default Products;
