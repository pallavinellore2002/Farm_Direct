
// Base URL of the FarmDirect FastAPI backend
const API_BASE_URL = "http://127.0.0.1:8000/api/v1";


// Reusable function to handle API responses
async function handleResponse(response) {

    // Convert the backend JSON response into JavaScript data
    const data = await response.json();

    // Check whether the API request was successful
    if (!response.ok) {

        // Display the error message returned by FastAPI
        throw new Error(
            data.detail || "Something went wrong"
        );
    }

    // Return the successful response data
    return data;
}


// 1. Customer registration API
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


// 2. Customer login API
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


// 3. Email verification API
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


// 4. Resend verification email API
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
