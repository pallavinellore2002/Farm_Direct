import { useEffect, useState } from "react";
import { Navigate } from "react-router-dom";
import { getCurrentUser } from "../services/authService";

export default function ProtectedRoute({ role, children }) {
    const [state, setState] = useState(() => ({ loading: Boolean(localStorage.getItem("access_token")), user: null }));

    useEffect(() => {
        const token = localStorage.getItem("access_token");
        if (!token) return;
        getCurrentUser(token)
            .then((user) => setState({ loading: false, user }))
            .catch(() => {
                localStorage.removeItem("access_token");
                setState({ loading: false, user: null });
            });
    }, []);

    if (state.loading) return <div className="page-loading">Checking your session…</div>;
    if (!state.user) return <Navigate to="/login" replace />;
    if (role && state.user.role !== role) {
        return <Navigate to={state.user.role === "FARMER" ? "/farmer/dashboard" : "/customer/dashboard"} replace />;
    }
    return children;
}
