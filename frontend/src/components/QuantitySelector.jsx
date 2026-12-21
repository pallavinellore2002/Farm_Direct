export default function QuantitySelector({ quantity, maxQuantity, onChange, disabled }) {
    return (
        <div className="quantity-selector">
            <button
                className="qty-btn minus"
                onClick={() => onChange(quantity - 1)}
                disabled={disabled || quantity <= 1}
            >
                −
            </button>
            <input
                type="number"
                className="qty-input"
                min="1"
                max={maxQuantity}
                value={quantity}
                onChange={(event) => {
                    const val = Number(event.target.value) || 1;
                    onChange(Math.max(1, Math.min(maxQuantity, val)));
                }}
                readOnly={disabled}
            />
            <button
                className="qty-btn plus"
                onClick={() => onChange(quantity + 1)}
                disabled={disabled || quantity >= maxQuantity}
            >
                +
            </button>
        </div>
    );
}
