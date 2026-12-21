import { Link } from "react-router-dom";

// The verification endpoint is deliberately inactive for the local workflow.
// Keeping this route makes the previous production workflow straightforward to restore.
function VerifyEmail() {
    return <div style={styles.container}><div style={styles.card}>
        <h1 style={styles.heading}>FarmDirect</h1>
        <h2>Email verification is disabled locally</h2>
        <p>New accounts can log in immediately in this development environment.</p>
        <Link to="/login" style={styles.link}>Go to login</Link>
    </div></div>;
}

const styles = { container: { minHeight: "100vh", display: "flex", justifyContent: "center", alignItems: "center", backgroundColor: "#f3f7f0", fontFamily: "Arial, sans-serif", padding: "20px" }, card: { backgroundColor: "#fff", padding: "40px", borderRadius: "12px", textAlign: "center", maxWidth: "450px", boxShadow: "0 4px 15px rgba(0,0,0,.1)" }, heading: { color: "#287a36" }, link: { color: "#287a36", fontWeight: "bold" } };
export default VerifyEmail;
