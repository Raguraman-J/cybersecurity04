import axios from 'axios';

const authApi = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5000/api',
  withCredentials: true, // Crucial: Transports secure HttpOnly cookies automatically
});

// Response Interceptor for handling transparent silent JWT token refreshment
authApi.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;

    // Detect specialized TOKEN_EXPIRED response from protect middleware
    if (
      error.response &&
      error.response.status === 401 &&
      error.response.data.code === 'TOKEN_EXPIRED' &&
      !originalRequest._retry
    ) {
      originalRequest._retry = true;

      try {
        console.log('[Axios Interceptor] Access token expired. Triggering silent session refresh...');
        
        // POST to refresh rotates both access and refresh cookies
        await authApi.post('/auth/refresh');
        
        console.log('[Axios Interceptor] Session refreshed successfully. Retrying original request.');
        return authApi(originalRequest);
      } catch (refreshError) {
        console.warn('[Axios Interceptor] Silent session refresh failed. User must log in again.');
        // Clean logout or bubble error to trigger AuthContext reset
        return Promise.reject(refreshError);
      }
    }

    return Promise.reject(error);
  }
);

export default authApi;
