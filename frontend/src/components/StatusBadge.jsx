export default function StatusBadge({ status }) {
    const key = String(status || "PENDING").toLowerCase();
    return (
        <span className={`status-badge ${key}`}>
            {String(status || "Pending").replaceAll("_", " ")}
        </span>
    );
}
