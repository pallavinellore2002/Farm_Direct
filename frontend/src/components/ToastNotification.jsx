export default function ToastNotification({ toast }) {
    if (!toast) return null;
    return (
        <div className={`toast toast-${toast.type}`} role="alert">
            <span className="toast-icon" aria-hidden="true">
                {toast.type === "success" ? "✓" : "!"}
            </span>
            {toast.message}
        </div>
    );
}
