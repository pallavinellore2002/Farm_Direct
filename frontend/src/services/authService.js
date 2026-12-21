
// Base URL of the FarmDirect FastAPI backend.
const API_BASE_URL = "http://127.0.0.1:8000/api/v1";

// Reusable function to process API responses.
async function handleResponse(response) {
    // Read the backend response as JSON.
    const data = await response.json();

    // If the backend returns an error, display its message.
    if (!response.ok) {
        throw new Error(
            data.detail || "Something went wrong. Please try again."
        );
    }

    return data;
}

// 1. Register a new customer or farmer.
export async function registerUser(userData) {
    const response = await fetch(
        `${API_BASE_URL}/auth/register`,
        {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
            },
            body: JSON.stringify(userData),
        }
    );

    return handleResponse(response);
}

// 2. Login using email and password.
export async function loginUser(loginData) {
    const response = await fetch(
        `${API_BASE_URL}/auth/login`,
        {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
            },
            body: JSON.stringify(loginData),
        }
    );

    return handleResponse(response);
}

// 3. Get the currently authenticated user's details.
export async function getCurrentUser(accessToken) {
    const response = await fetch(
        `${API_BASE_URL}/auth/me`,
        {
            method: "GET",
            headers: {
                Authorization: `Bearer ${accessToken}`,
            },
        }
    );

    return handleResponse(response);
}

// 4. Verify the user's email address.
export async function verifyEmail(token) {
    const response = await fetch(
        `${API_BASE_URL}/auth/verify-email`,
        {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
            },
            body: JSON.stringify({
                token: token,
            }),
        }
    );

    return handleResponse(response);
}

// 5. Resend the email verification link.
export async function resendVerification(email) {
    const response = await fetch(
        `${API_BASE_URL}/auth/resend-verification`,
        {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
            },
            body: JSON.stringify({
                email: email,
            }),
        }
    );

    return handleResponse(response);
}

// 6. Log out the current user by clearing the stored authentication token.
export function logout() {
    localStorage.removeItem("access_token");
}
