/**
 * Frontend Configuration
 * 
 * MANUAL SETUP REQUIRED:
 * Update API_BASE_URL to match your server:
 * - Local development: http://localhost:4000
 * - Production: https://yourdomain.com
 */

// API base URL - UPDATE THIS TO MATCH YOUR SERVER
const API_BASE_URL = 'http://localhost:4000';

/**
 * Store access token in sessionStorage (cleared when browser closes)
 * Token is obtained from login/register and refreshed automatically
 * Using sessionStorage instead of memory so token persists across page navigations
 */

/**
 * Get access token
 */
function getAccessToken() {
  return sessionStorage.getItem('accessToken');
}

/**
 * Set access token
 */
function setAccessToken(token) {
  if (token) {
    sessionStorage.setItem('accessToken', token);
  } else {
    sessionStorage.removeItem('accessToken');
  }
}

/**
 * Clear access token
 */
function clearAccessToken() {
  sessionStorage.removeItem('accessToken');
}

/**
 * Make authenticated API request
 */
async function apiRequest(endpoint, options = {}) {
  const url = `${API_BASE_URL}${endpoint}`;
  const token = getAccessToken();

  const headers = {
    'Content-Type': 'application/json',
    ...options.headers
  };

  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  try {
    const response = await fetch(url, {
      ...options,
      headers,
      credentials: 'include' // Include cookies (for refresh token)
    });

    // If token expired, try to refresh
    if (response.status === 401 && token && endpoint !== '/api/v1/auth/refresh') {
      const refreshed = await refreshToken();
      if (refreshed) {
        // Retry original request with new token
        return apiRequest(endpoint, options);
      } else {
        // Refresh failed, redirect to login
        redirectToLogin();
        throw new Error('Session expired');
      }
    }

    return response;
  } catch (error) {
    console.error('API request error:', error);
    throw error;
  }
}

/**
 * Refresh access token using refresh token from cookie
 */
async function refreshToken() {
  try {
    const response = await fetch(`${API_BASE_URL}/api/v1/auth/refresh`, {
      method: 'POST',
      credentials: 'include'
    });

    if (response.ok) {
      const data = await response.json();
      setAccessToken(data.accessToken);
      return true;
    }
    return false;
  } catch (error) {
    console.error('Token refresh failed:', error);
    return false;
  }
}

/**
 * Redirect to login page
 */
function redirectToLogin() {
  window.location.href = '/login.html';
}

/**
 * Check if user is authenticated and has required role
 */
async function checkAuth(requiredRole = null) {
  try {
    const response = await apiRequest('/api/v1/users/me');
    
    if (response.ok) {
      const data = await response.json();
      if (!requiredRole || data.user.role === requiredRole) {
        return data.user;
      } else {
        redirectToLogin();
        return null;
      }
    } else {
      redirectToLogin();
      return null;
    }
  } catch (error) {
    redirectToLogin();
    return null;
  }
}

