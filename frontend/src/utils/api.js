const BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';
export async function apiRequest(endpoint, options = {}) {
  // Fetch wrapper that attaches JWT token responses
  const token = localStorage.getItem('notespace_token') || sessionStorage.getItem('notespace_token');
  const response = await fetch(`${BASE_URL}${endpoint}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
  });
  // handles API errors
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data.message || 'Request failed');
  }
  return data;
}