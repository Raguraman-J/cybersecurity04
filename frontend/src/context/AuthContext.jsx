import React, { createContext, useState, useEffect } from 'react';
import authApi from '../api/authApi';

export const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  // Validate session status on application boot (request profile details)
  useEffect(() => {
    const checkAuthStatus = async () => {
      try {
        const response = await authApi.get('/auth/me');
        if (response.data.success) {
          setUser(response.data.user);
        }
      } catch (error) {
        console.log('[Auth Boot] No active session found.');
        setUser(null);
      } finally {
        setLoading(false);
      }
    };

    checkAuthStatus();
  }, []);

  // Login handler
  const login = async (email, password) => {
    try {
      const response = await authApi.post('/auth/login', { email, password });
      
      // If user has 2FA active, do not populate state yet; report requirement to form
      if (response.data.requires2FA) {
        return { requires2FA: true, userId: response.data.userId };
      }

      if (response.data.success) {
        setUser(response.data.user);
        return { success: true, user: response.data.user };
      }
    } catch (error) {
      throw error.response?.data || { message: 'An unexpected connection error occurred' };
    }
  };

  // Complete login with 2FA TOTP code
  const verify2FALogin = async (userId, token) => {
    try {
      const response = await authApi.post('/auth/verify-2fa', { userId, token });
      if (response.data.success) {
        setUser(response.data.user);
        return { success: true, user: response.data.user };
      }
    } catch (error) {
      throw error.response?.data || { message: 'Invalid 2FA verification code' };
    }
  };

  // Registration handler
  const register = async (name, email, password, confirmPassword) => {
    try {
      const response = await authApi.post('/auth/register', {
        name,
        email,
        password,
        confirmPassword,
      });
      return response.data;
    } catch (error) {
      throw error.response?.data || { message: 'An unexpected registration error occurred' };
    }
  };

  // Logout handler
  const logout = async () => {
    try {
      await authApi.post('/auth/logout');
    } catch (error) {
      console.error('[Logout Error] Failed during backend session removal:', error);
    } finally {
      // Always reset local user profile regardless of cookie deletion status
      setUser(null);
    }
  };

  // Initiate 2FA enrollment on Dashboard
  const enable2FA = async () => {
    try {
      const response = await authApi.post('/auth/enable-2fa');
      return response.data;
    } catch (error) {
      throw error.response?.data || { message: 'Failed to initiate 2FA setup' };
    }
  };

  // Finalize 2FA enrollment (first verification OTP)
  const confirm2FA = async (token) => {
    try {
      const response = await authApi.post('/auth/verify-2fa', { token });
      if (response.data.success) {
        // Update user state to reflect active 2FA status
        setUser(response.data.user);
        return response.data;
      }
    } catch (error) {
      throw error.response?.data || { message: 'Failed to verify 2FA token' };
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        login,
        verify2FALogin,
        register,
        logout,
        enable2FA,
        confirm2FA,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};
