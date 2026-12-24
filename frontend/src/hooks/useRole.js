import { useEffect, useState } from "react";
import { getCurrentUser } from "../services/authService";

// Returns the verified role of the logged-in user ("FARMER" | "CUSTOMER" | null if anonymous).
// Uses the server-verified /auth/me endpoint rather than any URL/query value.
export default function useRole() {
    const [role, setRole] = useState(null);

    useEffect(() => {
        let cancelled = false;
        const token = localStorage.getItem("access_token");
        if (!token) return;
        getCurrentUser(token)
            .then((user) => {
                if (!cancelled) setRole(user.role || null);
            })
            .catch(() => {
                if (!cancelled) setRole(null);
            });
        return () => {
            cancelled = true;
        };
    }, []);

    return role;
}

// Map a verified role + portal key to a destination route (no URL/param role trust).
// portal: "customer" | "farmer"
export function getPortalDestination(role, portal) {
    if (portal === "customer") {
        if (role === "FARMER") return "/farmer/dashboard"; // farmers land in their own portal
        if (role === "CUSTOMER") return "/customer/dashboard";
        return "/login"; // unauthenticated
    }
    // portal === "farmer"
    if (role === "FARMER") return "/farmer/dashboard";
    if (role === "CUSTOMER") return "/customer/dashboard"; // customers are not in the farmer portal
    return "/login"; // unauthenticated
}
