import { useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { api, imageUrl } from "../services/api";
import FarmerSidebar from "../components/FarmerSidebar";
import FarmerFooter from "../components/FarmerFooter";

const blank = {
    product_name: "",
    category_id: "",
    description: "",
    price_per_kg: "",
    available_quantity_kg: "",
    is_available: true,
    image: null,
};

function FarmerDashboard() {
    const navigate = useNavigate();
    const location = useLocation();
    const [user, setUser] = useState(null);
    const [products, setProducts] = useState([]);
    const [categories, setCategories] = useState([]);
    const [orders, setOrders] = useState([]);
    const [form, setForm] = useState(blank);
    const [editing, setEditing] = useState(null);
    const [message, setMessage] = useState("");
    const [error, setError] = useState("");
    const [saving, setSaving] = useState(false);

    const load = () =>
        Promise.all([
            api("/auth/me"),
            api("/farmer/products"),
            api("/customer/categories"),
            api("/farmer/orders"),
        ])
            .then(([me, inventory, options, incoming]) => {
                setUser(me);
                setProducts(inventory);
                setCategories(options);
                setOrders(incoming);
            })
            .catch((err) => setError(err.message));

    useEffect(() => {
        load();
    }, []);

    const summary = useMemo(
        () => ({
            listed: products.length,
            stock: products.reduce(
                (sum, product) => sum + Number(product.available_quantity_kg),
                0
            ),
            unavailable: products.filter(
                (product) =>
                    !product.is_available || Number(product.available_quantity_kg) === 0
            ).length,
            pending: orders.filter(
                (order) => order.status === "PENDING_FARMER_REVIEW"
            ).length,
        }),
        [products, orders]
    );

    const handleLogout = () => {
        localStorage.removeItem("access_token");
        navigate("/login", { replace: true });
    };

    const updateForm = (event) => {
        const { name, value, type, checked, files } = event.target;
        setForm({
            ...form,
            [name]: type === "checkbox" ? checked : type === "file" ? files[0] : value,
        });
    };

    const submit = async (event) => {
        event.preventDefault();
        setError("");
        setMessage("");
        if (!editing && !form.image) {
            setError("A product image is required.");
            return;
        }
        const body = new FormData();
        Object.entries(form).forEach(([key, value]) => {
            if (value !== null && value !== "") body.append(key, value);
        });
        try {
            setSaving(true);
            await api(editing ? `/farmer/products/${editing}` : "/farmer/products", {
                method: editing ? "PATCH" : "POST",
                body,
            });
            setMessage(editing ? "Product updated." : "Product added.");
            setForm(blank);
            setEditing(null);
            await load();
        } catch (err) {
            setError(err.message);
        } finally {
            setSaving(false);
        }
    };

    const edit = (product) => {
        setEditing(product.id);
        setForm({
            ...blank,
            ...product,
            category_id: String(product.category_id),
            image: null,
        });
        window.scrollTo({ top: 0, behavior: "smooth" });
    };

    const cancelEdit = () => {
        setEditing(null);
        setForm(blank);
        setError("");
        setMessage("");
    };

    const stock = async (product, delta) => {
        try {
            await api(`/farmer/products/${product.id}/stock`, {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ quantity_delta: delta }),
            });
            await load();
        } catch (err) {
            setError(err.message);
        }
    };

    const productAction = async (product, action) => {
        try {
            if (action === "delete" && !window.confirm(`Remove ${product.product_name}?`))
                return;
            if (action === "delete") {
                await api(`/farmer/products/${product.id}`, { method: "DELETE" });
            } else {
                const body = new FormData();
                body.append("is_available", String(!product.is_available));
                await api(`/farmer/products/${product.id}`, { method: "PATCH", body });
            }
            await load();
        } catch (err) {
            setError(err.message);
        }
    };

    const orderAction = async (order, action, itemId) => {
        try {
            const suffix = itemId ? `/items/${itemId}/cancel` : `/${action}`;
            await api(`/farmer/orders/${order.id}${suffix}`, { method: "POST" });
            await load();
        } catch (err) {
            setError(err.message);
        }
    };

    return (
        <div className="farmer-dashboard-page">
            <header className="farmer-top-nav">
                <div className="farmer-top-nav-left">
                    <h2 className="farmer-brand">FarmDirect</h2>
                </div>
                <div className="farmer-top-nav-right">
                    {user && (
                        <div className="farmer-user-info">
                            <span className="farmer-user-name">{user.name}</span>
                            <button
                                className="farmer-logout-btn"
                                onClick={handleLogout}
                            >
                                Logout
                            </button>
                        </div>
                    )}
                </div>
            </header>
            <div className="farmer-dashboard-body">
                <aside className="farmer-sidebar-layout">
                    <FarmerSidebar activePath={location.pathname} />
                </aside>
                <main className="farmer-dashboard-main">

                {location.pathname === "/farmer/dashboard" && (
                    <div className="dashboard-content-container">
                        <section className="dashboard-welcome">
                            <h1>Welcome back, {user ? user.name : "Farmer"}</h1>
                            <p>
                                Manage your harvest, stock, and customer orders from one place.
                            </p>
                        </section>

                        {error && <p className="dashboard-alert error">{error}</p>}
                        {message && <p className="dashboard-alert success">{message}</p>}

                        <section className="dashboard-stats">
                            {[
                                ["Total Products", summary.listed, "📦"],
                                ["Available Stock", `${summary.stock} kg`, "🌾"],
                                ["Unavailable", summary.unavailable, "⚠️"],
                                ["Pending Orders", summary.pending, "⏳"],
                            ].map(([label, value, icon]) => (
                                <article key={label} className="stat-card">
                                    <div className="stat-icon">{icon}</div>
                                    <span className="stat-label">{label}</span>
                                    <strong className="stat-value">{value}</strong>
                                </article>
                            ))}
                        </section>

                        <section className="dashboard-quick-actions">
                            <h2>Quick Actions</h2>
                            <div className="quick-actions-grid">
                                <button
                                    className="quick-action-btn"
                                    onClick={() => navigate("/farmer/add-product")}
                                >
                                    ➕ Add New Product
                                </button>
                                <button
                                    className="quick-action-btn"
                                    onClick={() => navigate("/farmer/products")}
                                >
                                    📦 View My Products
                                </button>
                                <button
                                    className="quick-action-btn"
                                    onClick={() => navigate("/farmer/orders")}
                                >
                                    🧾 Manage Orders
                                </button>
                            </div>
                        </section>

                        <section className="dashboard-recent-products">
                            <div className="section-header">
                                <h2>Recently Added Products</h2>
                                <button
                                    className="view-all-btn"
                                    onClick={() => navigate("/farmer/products")}
                                >
                                    View All Products
                                </button>
                            </div>
                            <div className="product-overview-grid">
                                {products.slice(0, 4).length > 0 ? (
                                    products.slice(0, 4).map((product) => (
                                        <article
                                            key={product.id}
                                            className="product-overview-card"
                                        >
                                            <img
                                                src={imageUrl(product.image_url)}
                                                alt={product.product_name}
                                            />
                                            <div className="product-overview-info">
                                                <small>{product.category}</small>
                                                <h3>{product.product_name}</h3>
                                                <strong>₹{product.price_per_kg}/kg</strong>
                                                <p>
                                                    {product.available_quantity_kg} kg ·
                                                    {product.is_available
                                                        ? "Available"
                                                        : "Unavailable"}
                                                </p>
                                            </div>
                                        </article>
                                    ))
                                ) : (
                                        <p className="empty-state">
                                            No products added yet.
                                        </p>
                                    )}
                            </div>
                        </section>

                        <section className="dashboard-recent-orders">
                            <div className="section-header">
                                <h2>Recent Orders</h2>
                                <button
                                    className="view-all-btn"
                                    onClick={() => navigate("/farmer/orders")}
                                >
                                    View All Orders
                                </button>
                            </div>
                            {orders.length > 0 ? (
                                <div className="table-responsive">
                                    <table className="recent-orders-table">
                                    <thead>
                                        <tr>
                                            <th>Order ID</th>
                                            <th>Customer</th>
                                            <th>Products</th>
                                            <th>Date</th>
                                            <th>Total</th>
                                            <th>Status</th>
                                            <th>Action</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {orders.slice(0, 5).map((order) => {
                                            const total = order.items.reduce(
                                                (sum, item) =>
                                                    sum +
                                                    Number(item.quantity_kg) *
                                                        Number(item.quoted_unit_price),
                                                0
                                            );
                                            return (
                                                <tr key={order.id}>
                                                    <td>#{order.id}</td>
                                                    <td>{order.delivery?.customer_name || "Customer"}</td>
                                                    <td>
                                                        {order.items
                                                            .map(
                                                                (item) =>
                                                                    item.product_name
                                                            )
                                                            .join(", ")}
                                                    </td>
                                                    <td>{new Date(
                                                        order.created_at
                                                    ).toLocaleDateString()}</td>
                                                    <td>₹{total.toFixed(2)}</td>
                                                    <td>
                                                        <span
                                                            className={
                                                                "order-status " +
                                                                order.status
                                                                    .toLowerCase()
                                                            }
                                                        >
                                                            {order.status
                                                                .replaceAll(
                                                                    "_",
                                                                    " "
                                                                )}
                                                        </span>
                                                    </td>
                                                    <td>
                                                        <button
                                                            className="view-detail-btn"
                                                            onClick={() =>
                                                                navigate(
                                                                    `/farmer/orders`
                                                                )
                                                            }
                                                        >
                                                            Details
                                                        </button>
                                                    </td>
                                                </tr>
                                            );
                                        })}
                                    </tbody>
                                </table>
                                </div>
                            ) : (
                                <p className="empty-state">
                                    No recent orders.
                                </p>
                            )}
                        </section>

                        <section className="dashboard-stock-alerts">
                            <h2>Stock Alerts</h2>
                            {products.filter(
                                (p) =>
                                    !p.is_available ||
                                    Number(p.available_quantity_kg) <= 5
                            ).length > 0 ? (
                                <div className="stock-alerts-grid">
                                    {products
                                        .filter(
                                            (p) =>
                                                !p.is_available ||
                                                Number(p.available_quantity_kg) <= 5
                                        )
                                        .map((product) => (
                                            <article
                                                key={product.id}
                                                className="stock-alert-card"
                                            >
                                                <img
                                                    src={imageUrl(
                                                        product.image_url
                                                    )}
                                                    alt={product.product_name}
                                                />
                                                <div className="stock-alert-info">
                                                    <small>{product.category}</small>
                                                    <h3>{product.product_name}</h3>
                                                    <strong
                                                        className={
                                                            "stock-status " +
                                                            (product.is_available
                                                                ? "low-stock"
                                                                : "out-of-stock")
                                                        }
                                                    >
                                                        {product.is_available
                                                            ? `Low Stock: ${product.available_quantity_kg} kg`
                                                            : "Unavailable"}
                                                    </strong>
                                                </div>
                                            </article>
                                        ))}
                                </div>
                            ) : (
                                <p className="empty-state">
                                    All products are well stocked.
                                </p>
                            )}
                        </section>
                    </div>
                )}

                {location.pathname === "/farmer/add-product" && (
                    <>
                        <section className="farmer-panel" id="add-product-section">
                    <h2>{editing ? "Edit product" : "Add new product"}</h2>
                    <form className="product-form" onSubmit={submit}>
                        <input
                            required
                            name="product_name"
                            placeholder="Product name"
                            value={form.product_name}
                            onChange={updateForm}
                        />
                        <select
                            required
                            name="category_id"
                            value={form.category_id}
                            onChange={updateForm}
                        >
                            <option value="">Product category</option>
                            {categories.map((category) => (
                                <option key={category.id} value={category.id}>
                                    {category.name}
                                </option>
                            ))}
                        </select>
                        <input
                            required
                            name="price_per_kg"
                            type="number"
                            min="0"
                            step="0.01"
                            placeholder="Price per kg (₹)"
                            value={form.price_per_kg}
                            onChange={updateForm}
                        />
                        <input
                            required
                            name="available_quantity_kg"
                            type="number"
                            min="0"
                            step="0.001"
                            placeholder="Available quantity (kg)"
                            value={form.available_quantity_kg}
                            onChange={updateForm}
                        />
                        <textarea
                            name="description"
                            placeholder="Product description"
                            value={form.description || ""}
                            onChange={updateForm}
                        />
                        <label className="file-label">
                            Product image
                            <input
                                name="image"
                                type="file"
                                accept="image/jpeg,image/png,image/gif,image/webp"
                                onChange={updateForm}
                            />
                        </label>
                        {form.image && (
                            <img
                                className="image-preview"
                                src={URL.createObjectURL(form.image)}
                                alt="Selected preview"
                            />
                        )}
                        <label>
                            <input
                                name="is_available"
                                type="checkbox"
                                checked={form.is_available}
                                onChange={updateForm}
                            />
                            Available to customers
                        </label>
                        <div className="form-actions">
                            <button className="primary-btn" disabled={saving}>
                                {saving ? "Saving…" : editing ? "Save changes" : "Add product"}
                            </button>
                            {editing && (
                                <button
                                    type="button"
                                    className="cancel-btn"
                                    onClick={() => {
                                        setEditing(null);
                                        setForm(blank);
                                    }}
                                >
                                    Cancel
                                </button>
                            )}
                        </div>
                    </form>
                </section>
                    </>
                )}

                {location.pathname === "/farmer/products" && (
                    <>
                        <section className="farmer-panel" id="my-products-section">
                    <h2>My products</h2>
                    <div className="farmer-product-grid">
                        {products.length > 0 ? (
                            products.map((product) => (
                                <article className="farmer-product" key={product.id}>
                                    <img
                                        src={imageUrl(product.image_url)}
                                        alt={product.product_name}
                                    />
                                    <div>
                                        <small>{product.category}</small>
                                        <h3>{product.product_name}</h3>
                                        <p>{product.description}</p>
                                        <strong>₹{product.price_per_kg}/kg</strong>
                                        <p>
                                            {product.available_quantity_kg} kg ·
                                            {product.is_available ? "Available" : "Unavailable"}
                                        </p>
                                        <div className="stock-controls">
                                            <button
                                                onClick={() => stock(product, -1)}
                                                disabled={
                                                    Number(product.available_quantity_kg) < 1
                                                }
                                            >
                                                −
                                            </button>
                                            <span>Stock</span>
                                            <button onClick={() => stock(product, 1)}>
                                                +
                                            </button>
                                        </div>
                                        <div className="action-buttons">
                                            <button onClick={() => edit(product)}>Edit</button>
                                            <button
                                                onClick={() =>
                                                    productAction(product, "availability")
                                                }
                                            >
                                                {product.is_available
                                                    ? "Mark unavailable"
                                                    : "Mark available"}
                                            </button>
                                            <button
                                                className="danger-btn"
                                                onClick={() =>
                                                    productAction(product, "delete")
                                                }
                                            >
                                                Delete
                                            </button>
                                        </div>
                                    </div>
                                </article>
                            ))
                        ) : (
                            <p>No products listed yet.</p>
                        )}
                    </div>
                </section>
                    </>
                )}

                {location.pathname === "/farmer/orders" && (
                    <>
                        <section className="farmer-panel" id="orders-section">
                    <h2>Customer orders</h2>
                    {orders.length > 0 ? (
                        orders.map((order) => (
                            <article className="farmer-order-card" key={order.id}>
                                <div className="order-info">
                                    <strong>Order #{order.id}</strong>
                                    <span className="status">
                                        {order.status.replaceAll("_", " ")}
                                    </span>
                                    {order.delivery && (
                                        <p>
                                            {order.delivery.customer_name} ·
                                            {order.delivery.mobile_number}<br />
                                            {order.delivery.delivery_address},{" "}
                                            {order.delivery.city}, {order.delivery.state} —{" "}
                                            {order.delivery.pin_code}
                                        </p>
                                    )}
                                    {order.items.map(
                                        (item) => (
                                            <p key={item.id}>
                                                {item.product_name} —{" "}
                                                {item.quantity_kg} kg at ₹{" "}
                                                {item.quoted_unit_price} · {item.status}
                                                {item.status === "ACCEPTED" && (
                                                    <button
                                                        className="cancel-item-btn"
                                                        onClick={() =>
                                                            orderAction(
                                                                order,
                                                                "",
                                                                item.id
                                                            )
                                                        }
                                                    >
                                                        Cancel item
                                                    </button>
                                                )}
                                            </p>
                                        )
                                    )}
                                </div>
                                {order.status === "PENDING_FARMER_REVIEW" && (
                                    <div className="order-actions">
                                        <button
                                            className="primary-btn"
                                            onClick={() =>
                                                orderAction(order, "accept")
                                            }
                                        >
                                            Accept order
                                        </button>
                                        <button
                                            className="danger-btn"
                                            onClick={() => orderAction(order, "reject")}
                                        >
                                            Reject
                                        </button>
                                    </div>
                                )}
                            </article>
                        ))
                    ) : (
                        <p>No customer orders yet.</p>
                    )}
                </section>
                    </>
                )}

                {location.pathname === "/farmer/profile" && (
                    <>
                        <section className="farmer-panel">
                            <h2>Profile</h2>
                            {user ? (
                                <div className="profile-card">
                                    <p><strong>Name:</strong> {user.name}</p>
                                    <p><strong>Email:</strong> {user.email}</p>
                                    <p><strong>Phone:</strong> {user.phone_number}</p>
                                    <p><strong>Role:</strong> {user.role}</p>
                                    <p><strong>Account ID:</strong> {user.id}</p>
                                    <p><strong>Status:</strong> {user.is_active ? "Active" : "Inactive"}</p>
                                </div>
                            ) : (
                                <p>Loading profile...</p>
                            )}
                        </section>
                    </>
                )}

                {editing !== null && (
                    <div className="edit-modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="edit-product-title">
                        <div className="edit-modal">
                            <div className="edit-modal-header">
                                <h2 id="edit-product-title">Edit Product</h2>
                                <button
                                    type="button"
                                    className="edit-modal-close"
                                    onClick={cancelEdit}
                                    aria-label="Close edit modal"
                                >
                                    &times;
                                </button>
                            </div>

                            <form
                                className="edit-modal-form"
                                onSubmit={(event) => {
                                    event.preventDefault();
                                    submit(event);
                                }}
                            >
                                {error && <p className="edit-modal-error">{error}</p>}

                                <div className="edit-modal-image-row">
                                    {form.image ? (
                                        <img
                                            className="edit-modal-preview"
                                            src={URL.createObjectURL(form.image)}
                                            alt="New product preview"
                                        />
                                    ) : (
                                        <img
                                            className="edit-modal-preview"
                                            src={imageUrl(form.image_url)}
                                            alt={form.product_name || "Product"}
                                        />
                                    )}
                                    <label className="file-label edit-modal-file">
                                        Replace image
                                        <input
                                            name="image"
                                            type="file"
                                            accept="image/jpeg,image/png,image/gif,image/webp"
                                            onChange={updateForm}
                                        />
                                    </label>
                                </div>

                                <div className="edit-modal-grid">
                                    <label className="edit-modal-field">
                                        <span>Product name</span>
                                        <input
                                            required
                                            name="product_name"
                                            maxLength={160}
                                            value={form.product_name}
                                            onChange={updateForm}
                                        />
                                    </label>

                                    <label className="edit-modal-field">
                                        <span>Category</span>
                                        <select
                                            required
                                            name="category_id"
                                            value={form.category_id}
                                            onChange={updateForm}
                                        >
                                            <option value="">Product category</option>
                                            {categories.map((category) => (
                                                <option key={category.id} value={String(category.id)}>
                                                    {category.name}
                                                </option>
                                            ))}
                                        </select>
                                    </label>

                                    <label className="edit-modal-field">
                                        <span>Price per kg (₹)</span>
                                        <input
                                            required
                                            name="price_per_kg"
                                            type="number"
                                            min="0"
                                            step="0.01"
                                            value={form.price_per_kg}
                                            onChange={updateForm}
                                        />
                                    </label>

                                    <label className="edit-modal-field">
                                        <span>Available quantity (kg)</span>
                                        <input
                                            required
                                            name="available_quantity_kg"
                                            type="number"
                                            min="0"
                                            step="0.001"
                                            value={form.available_quantity_kg}
                                            onChange={updateForm}
                                        />
                                    </label>

                                    <label className="edit-modal-field edit-modal-field-wide">
                                        <span>Description</span>
                                        <textarea
                                            name="description"
                                            maxLength={2000}
                                            value={form.description || ""}
                                            onChange={updateForm}
                                        />
                                    </label>
                                </div>

                                <label className="edit-modal-available">
                                    <input
                                        name="is_available"
                                        type="checkbox"
                                        checked={form.is_available}
                                        onChange={updateForm}
                                    />
                                    Available to customers
                                </label>

                                <div className="edit-modal-actions">
                                    <button
                                        type="submit"
                                        className="primary-btn"
                                        disabled={saving}
                                    >
                                        {saving ? "Updating…" : "Update Product"}
                                    </button>
                                    <button
                                        type="button"
                                        className="cancel-btn"
                                        onClick={cancelEdit}
                                        disabled={saving}
                                    >
                                        Cancel
                                    </button>
                                </div>
                            </form>
                        </div>
                    </div>
                )}

                <FarmerFooter />
            </main>
        </div>
    </div>
    );
}

export default FarmerDashboard;
