import { Link, useNavigate } from "react-router-dom";
import { useCart } from "../context/CartContext";
import QuantitySelector from "../components/QuantitySelector";
import CustomerFooter from "../components/CustomerFooter";
import "./Cart.css";

function Cart() {
    const navigate = useNavigate();
    const {
        cartItems,
        updateQuantity,
        removeFromCart,
        cartTotal,
        cartCount
    } = useCart();

    const handleCheckout = () => navigate("/checkout");

    return (
        <div className="cart-page">
            <div className="cart-page-inner">
                <header className="cart-header">
                    <h1>Your Cart</h1>
                    <p className="cart-subtitle">
                        Review your selected products and proceed to checkout.
                    </p>
                </header>

                {cartItems.length === 0 ? (
                    <div className="empty-cart">
                        <h2>Your cart is empty!</h2>
                        <p>
                            Explore our products and add fresh agricultural
                            products to your cart.
                        </p>
                        <Link to="/customer/dashboard" className="continue-shopping">
                            Explore Products
                        </Link>
                    </div>
                ) : (
                    <>
                        <div className="cart-layout">
                            <div className="cart-items">
                                {cartItems.map((item) => (
                                    <div className="cart-item" key={item.id}>
                                        <img
                                            src={item.image_url ? `http://127.0.0.1:8000${item.image_url}` : "https://placehold.co/600x400"}
                                            alt={item.product_name}
                                        />
                                        <div className="cart-item-info">
                                            <h3>{item.product_name}</h3>
                                            <p>Farmer: {item.farmer_name}</p>
                                            <p>Price: ₹{item.price_per_kg} / kg</p>
                                            <div className="cart-quantity">
                                                <QuantitySelector
                                                    quantity={item.quantity}
                                                    maxQuantity={item.availableStock}
                                                    onChange={(next) =>
                                                        updateQuantity(item.id, next)
                                                    }
                                                />
                                                <button
                                                    className="remove-btn"
                                                    onClick={() => removeFromCart(item.id)}
                                                >
                                                    Remove
                                                </button>
                                            </div>
                                            <p className="item-total">
                                                Subtotal: ₹
                                                {item.price_per_kg * item.quantity}
                                            </p>
                                        </div>
                                    </div>
                                ))}
                            </div>
                            <aside className="cart-summary">
                                <h2>Cart Summary</h2>
                                <div className="summary-row">
                                    <span>Total Quantity</span>
                                    <span>{cartCount} kg</span>
                                </div>
                                <div className="summary-row summary-total">
                                    <span>Total Amount</span>
                                    <span>₹{cartTotal.toFixed(2)}</span>
                                </div>
                                <button
                                    className="checkout-btn"
                                    onClick={handleCheckout}
                                >
                                    Proceed to Checkout
                                </button>
                                <Link
                                    to="/customer/dashboard"
                                    className="continue-shopping-link"
                                >
                                    Continue Shopping
                                </Link>
                            </aside>
                        </div>
                    </>
                )}
            </div>
            <CustomerFooter />
        </div>
    );
}

export default Cart;
