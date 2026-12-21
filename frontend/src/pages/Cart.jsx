
import { Link, useNavigate } from "react-router-dom";
import { useCart } from "../context/CartContext";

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

    return (
        <div className="cart-page">

            <h1>My Shopping Cart</h1>

            <p className="cart-count">
                Total Quantity: {cartCount} kg
            </p>

            {cartItems.length === 0 ? (

                <div className="empty-cart">

                    <h2>Your cart is empty!</h2>

                    <p>
                        Explore our products and add fresh
                        agricultural products to your cart.
                    </p>

                    <Link
                        to="/products"
                        className="continue-shopping"
                    >
                        Explore Products
                    </Link>

                </div>

            ) : (

                <>

                    <div className="cart-items">

                        {cartItems.map((item) => (

                            <div
                                className="cart-item"
                                key={item.id}
                            >

                                <img
                                src={item.image_url ? `http://127.0.0.1:8000${item.image_url}` : "https://placehold.co/600x400"}
                                alt={item.product_name}
                                />

                                <div className="cart-item-info">

                                    <h3>{item.product_name}</h3>

                                    <p>
                                        Farmer: {item.farmer_name}
                                    </p>

                                    <p>
                                        Price: ₹{item.price_per_kg} / kg
                                    </p>

                                    <p>
                                        Available Stock: {item.availableStock} kg
                                    </p>

                                    <div className="cart-quantity">

                                        <button
                                            onClick={() =>
                                                updateQuantity(
                                                    item.id,
                                                    item.quantity - 1
                                                )
                                            }
                                            disabled={item.quantity <= 1}
                                        >
                                            -
                                        </button>

                                        <span>
                                            {item.quantity} kg
                                        </span>

                                        <button
                                            onClick={() =>
                                                updateQuantity(
                                                    item.id,
                                                    item.quantity + 1
                                                )
                                            }
                                            disabled={
                                                item.quantity >= item.availableStock
                                            }
                                        >
                                            +
                                        </button>

                                    </div>

                                    <p className="item-total">
                                        Subtotal: ₹
                                        {item.price_per_kg * item.quantity}
                                    </p>

                                    <button
                                        className="remove-btn"
                                        onClick={() =>
                                            removeFromCart(item.id)
                                        }
                                    >
                                        Remove
                                    </button>

                                </div>

                            </div>

                        ))}

                    </div>

                    <div className="cart-summary">

                        <h2>Cart Summary</h2>

                        <p>
                            Total Quantity: {cartCount} kg
                        </p>

                        <h3>
                            Total Amount: ₹{cartTotal}
                        </h3>

                        <button
                            className="checkout-btn"
                            onClick={() => navigate("/checkout")}
                                
                        >
                            Proceed to Checkout
                        </button>

                        <Link
                            to="/products"
                            className="continue-shopping"
                        >
                            Continue Shopping
                        </Link>

                    </div>

                </>

            )}

        </div>
    );
}

export default Cart;
