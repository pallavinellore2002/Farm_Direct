const API_BASE_URL = "http://127.0.0.1:8000/api/v1";
export const API_ORIGIN = "http://127.0.0.1:8000";

export async function api(path, options = {}) {
    const token = localStorage.getItem("access_token");
    const headers = { ...(options.headers || {}) };
    if (token) headers.Authorization = `Bearer ${token}`;
    const response = await fetch(`${API_BASE_URL}${path}`, { ...options, headers });
    const contentType = response.headers.get("content-type") || "";
    const data = response.status === 204 ? null : contentType.includes("application/json") ? await response.json() : null;
    if (!response.ok) {
        if (response.status === 401) localStorage.removeItem("access_token");
        throw new Error(data?.detail || "The request could not be completed.");
    }
    return data;
}

export const imageUrl = (path) => path ? `${API_ORIGIN}${path}` : "https://placehold.co/600x400/e7f2e3/287a36?text=FarmDirect";
