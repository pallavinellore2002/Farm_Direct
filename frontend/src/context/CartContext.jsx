
import {
    createContext,
    useContext,
    useState
} from "react";

const CartContext = createContext(null);

export function CartProvider({ children }) {

    const [cartItems, setCartItems] = useState([]);

    // Add a product to the cart.
    const addToCart = (product, quantity) => {

        if (
            !Number.isInteger(quantity) ||
            quantity < 1
        ) {
            return false;
        }

        const existingItem = cartItems.find(
            (item) => item.id === product.id
        );

        const currentQuantity = existingItem
            ? existingItem.quantity
            : 0;

        // Check available stock.
        if (
            currentQuantity + quantity >
            product.available_quantity_kg
        ) {
            return false;
        }

        setCartItems((previousItems) => {

            const existingProduct = previousItems.find(
                (item) => item.id === product.id
            );

            if (existingProduct) {

                return previousItems.map((item) =>
                    item.id === product.id
                        ? {
                            ...item,
                            quantity: item.quantity + quantity
                        }
                        : item
                );
            }

            return [
                ...previousItems,
                {
                    ...product,
                    availableStock: Number(product.available_quantity_kg),
                    quantity: quantity
                }
            ];
        });

        return true;
    };

    // Update the quantity of a cart product.
    const updateQuantity = (productId, quantity) => {

        setCartItems((previousItems) =>
            previousItems.map((item) => {

                if (item.id !== productId) {
                    return item;
                }

                if (
                    !Number.isInteger(quantity) ||
                    quantity < 1 ||
                    quantity > item.availableStock
                ) {
                    return item;
                }

                return {
                    ...item,
                    quantity: quantity
                };
            })
        );
    };

    // Remove a product from the cart.
    const removeFromCart = (productId) => {

        setCartItems((previousItems) =>
            previousItems.filter(
                (item) => item.id !== productId
            )
        );
    };

    // Calculate the total amount.
    const cartTotal = cartItems.reduce(
        (total, item) =>
            total + item.price_per_kg * item.quantity,
        0
    );

    // Calculate the total quantity in kg.
    const cartCount = cartItems.reduce(
        (total, item) =>
            total + item.quantity,
        0
    );

    return (
        <CartContext.Provider
            value={{
                cartItems,
                addToCart,
                updateQuantity,
                removeFromCart,
                cartTotal,
                cartCount
            }}
        >
            {children}
        </CartContext.Provider>
    );
}

// Custom hook to access Cart Context.
// eslint-disable-next-line react-refresh/only-export-components
export function useCart() {
    const context = useContext(CartContext);

    if (!context) {
        throw new Error(
            "useCart must be used inside CartProvider"
        );
    }

    return context;
}
