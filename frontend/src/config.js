// Dynamic backend API selection:
// 1. If VITE_API_URL environment variable is provided (e.g., when hosted on Vercel), use it.
// 2. Otherwise, fall back to localhost port 5000 for local development.
const API_URL = import.meta.env.VITE_API_URL || 'http://127.0.0.1:5000';

export default API_URL;
