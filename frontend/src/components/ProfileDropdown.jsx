import { useRef, useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { logout } from "../services/authService";

export default function ProfileDropdown({ user }) {
    const [dropdownOpen, setDropdownOpen] = useState(false);
    const profileRef = useRef(null);
    const navigate = useNavigate();

    const handleLogout = () => {
        setDropdownOpen(false);
        logout();
        navigate("/login", { replace: true });
    };

    useEffect(() => {
        const handleClickOutside = (event) => {
            if (dropdownOpen && profileRef.current && !profileRef.current.contains(event.target)) {
                setDropdownOpen(false);
            }
        };
        document.addEventListener("mousedown", handleClickOutside);
        return () => document.removeEventListener("mousedown", handleClickOutside);
    }, [dropdownOpen]);

    if (!user) return null;

    return (
        <div className="profile-section" ref={profileRef}>
            <button
                className="user-avatar"
                onClick={() => setDropdownOpen((prev) => !prev)}
                aria-label="Profile menu"
                aria-expanded={dropdownOpen}
            >
                {user.name ? user.name.charAt(0).toUpperCase() : "U"}
            </button>
            {dropdownOpen && (
                <div className="profile-dropdown">
                    <div className="profile-dropdown-header">
                        <h3 className="profile-dropdown-name">{user.name}</h3>
                        <span className="profile-dropdown-role">
                            {user.role.charAt(0) + user.role.slice(1).toLowerCase()}
                        </span>
                    </div>
                    <div className="profile-dropdown-divider"></div>
                    <button className="profile-dropdown-item" onClick={handleLogout}>
                        Logout
                    </button>
                </div>
            )}
        </div>
    );
}
