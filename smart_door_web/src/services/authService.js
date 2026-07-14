import { apiClient } from './apiClient.js';
import { AUTH_TOKEN_KEY, CURRENT_USER_KEY } from '../core/constants.js';

/**
 * Temporary local login today (any non-empty email/password succeeds
 * against the backend's mock endpoint). Structured so swapping in real
 * JWT-based auth only requires changing `login()`'s implementation —
 * callers and token storage stay the same.
 */
export const authService = {
  async login(email, password) {
    const user = await apiClient.post('/login', { email, password });
    localStorage.setItem(CURRENT_USER_KEY, JSON.stringify(user));
    if (user.token) localStorage.setItem(AUTH_TOKEN_KEY, user.token);
    return user;
  },

  logout() {
    localStorage.removeItem(CURRENT_USER_KEY);
    localStorage.removeItem(AUTH_TOKEN_KEY);
  },

  getCachedUser() {
    const raw = localStorage.getItem(CURRENT_USER_KEY);
    return raw ? JSON.parse(raw) : null;
  },
};
