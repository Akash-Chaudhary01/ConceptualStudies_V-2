import axios from "axios";

// The production build may not receive REACT_APP_BACKEND_URL from the host.
// Keep the known live Emergent API origin as a fallback; an explicit build
// environment value always takes precedence.
const BACKEND_URL = (
    process.env.REACT_APP_BACKEND_URL ||
    "https://commerce-mastery-8.preview.emergentagent.com"
).replace(/\/+$/, "");

export const API = `${BACKEND_URL}/api`;

const api = axios.create({
    baseURL: API,
    withCredentials: true,
});

export default api;
