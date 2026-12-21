import StatusBadge from "./StatusBadge";

export default function OrderCard({ order, onAccept, onReject }) {
    return (
        <article className="order-card">
            <div className="order-header">
                <span className="order-id">Order #{order.id}</span>
                <StatusBadge status={order.status} />
            </div>
            {order.delivery && (
                <p className="order-customer">
                    {order.delivery.customer_name} &bull;
                    {order.delivery.mobile_number}
                </p>
            )}
            <div className="order-items">
                {order.items.map((item) => (
                    <p key={item.id} className="order-item">
                        {item.product_name} &mdash; {item.quantity_kg} kg &bull;
                        ₹{item.quoted_unit_price}
                    </p>
                ))}
            </div>
            <p className="order-total">Total: ₹{order.total_amount || 0}</p>
            <div className="order-actions">
                {order.status === "PENDING_FARMER_REVIEW" && (
                    <>
                        <button className="btn-accept" onClick={() => onAccept(order)}>
                            Accept Order
                        </button>
                        <button className="btn-reject" onClick={() => onReject(order)}>
                            Reject
                        </button>
                    </>
                )}
            </div>
        </article>
    );
}
