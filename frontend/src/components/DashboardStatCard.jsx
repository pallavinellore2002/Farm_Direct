export default function DashboardStatCard({ label, value, icon }) {
    return (
        <article className="stat-card">
            <div className="stat-icon">{icon}</div>
            <span className="stat-label">{label}</span>
            <strong className="stat-value">{value}</strong>
        </article>
    );
}
