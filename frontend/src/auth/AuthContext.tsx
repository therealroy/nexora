import React, { createContext, useContext, useEffect, useState } from 'react';
import { authApi } from '../api/authApi';
import type { GoogleLoginRequest, LoginRequest, RegisterRequest } from '../types';

export interface AuthUser {
  token: string;
  email: string;
  role: string;
  userId: string;
  userProfileId?: string;
  fullName?: string;
  picture?: string;
}

interface AuthContextType {
  user: AuthUser | null;
  isAuthenticated: boolean;
  isAdmin: boolean;
  loading: boolean;
  login: (credentials: LoginRequest) => Promise<void>;
  googleLogin: (request: GoogleLoginRequest) => Promise<void>;
  adminLogin: (credentials: LoginRequest) => Promise<void>;
  register: (data: RegisterRequest) => Promise<void>;
  logout: () => Promise<void>;
  updateUser: (updates: Partial<AuthUser>) => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState<boolean>(true);

  useEffect(() => {
    const savedToken = localStorage.getItem('autojob_token');
    const savedUserJson = localStorage.getItem('autojob_user');
    if (savedToken && savedUserJson) {
      try {
        const parsedUser = JSON.parse(savedUserJson);
        setUser(parsedUser);
      } catch {
        localStorage.removeItem('autojob_token');
        localStorage.removeItem('autojob_user');
      }
    }
    setLoading(false);
  }, []);

  const login = async (credentials: LoginRequest) => {
    const response = await authApi.login(credentials);
    if ((response.status === 200 || (response as any).success) && response.data) {
      const d = response.data as any;
      const token = d.TOKEN || d.token;
      if (!token || token === 'undefined') {
        throw new Error('Token was not returned by login API.');
      }
      const authUser: AuthUser = {
        token,
        email: d.EMAIL || d.email || credentials.EMAIL,
        role: d.ROLE || d.role || 'User',
        userId: d.USER_ID || d.userId || d.useR_ID || d.id || '',
        userProfileId: d.USER_PROFILE_ID || d.userProfileId || d.useR_PROFILE_ID || '',
        fullName: d.FULL_NAME || d.fullName || d.fulL_NAME || d.EMAIL || d.email || credentials.EMAIL,
      };
      localStorage.setItem('autojob_token', authUser.token);
      localStorage.setItem('autojob_user', JSON.stringify(authUser));
      setUser(authUser);
    } else {
      throw new Error(response.message || 'Login failed');
    }
  };

  const googleLogin = async (request: GoogleLoginRequest) => {
    const response = await authApi.googleLogin(request);
    if ((response.status === 200 || (response as any).success) && response.data) {
      const d = response.data as any;
      const token = d.TOKEN || d.token;
      if (!token || token === 'undefined') {
        throw new Error('Token was not returned by Google login API.');
      }
      const authUser: AuthUser = {
        token,
        email: d.EMAIL || d.email || request.Email || '',
        role: d.ROLE || d.role || 'User',
        userId: d.USER_ID || d.userId || d.useR_ID || d.id || '',
        userProfileId: d.USER_PROFILE_ID || d.userProfileId || d.useR_PROFILE_ID || '',
        fullName: d.FULL_NAME || d.fullName || d.fulL_NAME || request.FullName || d.EMAIL || d.email || 'User',
        picture: d.PICTURE || d.picture || request.Picture,
      };
      localStorage.setItem('autojob_token', authUser.token);
      localStorage.setItem('autojob_user', JSON.stringify(authUser));
      setUser(authUser);
    } else {
      throw new Error(response.message || 'Google login failed');
    }
  };

  const adminLogin = async (credentials: LoginRequest) => {
    const response = await authApi.adminLogin(credentials);
    if ((response.status === 200 || (response as any).success) && response.data) {
      const d = response.data as any;
      const token = d.TOKEN || d.token;
      if (!token || token === 'undefined') {
        throw new Error('Token was not returned by admin login API.');
      }
      const authUser: AuthUser = {
        token,
        email: d.EMAIL || d.email || credentials.EMAIL,
        role: d.ROLE || d.role || 'Admin',
        userId: d.ADMIN_ID || d.adminId || d.USER_ID || d.userId || '',
        fullName: d.FULL_NAME || d.fullName || 'System Administrator',
      };
      localStorage.setItem('autojob_token', authUser.token);
      localStorage.setItem('autojob_user', JSON.stringify(authUser));
      setUser(authUser);
    } else {
      throw new Error(response.message || 'Admin login failed');
    }
  };

  const register = async (data: RegisterRequest) => {
    const response = await authApi.register(data);
    if ((response.status === 201 || response.status === 200 || (response as any).success) && response.data) {
      const d = response.data as any;
      const token = d.TOKEN || d.token;
      if (!token || token === 'undefined') {
        throw new Error('Token was not returned by register API.');
      }
      const authUser: AuthUser = {
        token,
        email: d.EMAIL || d.email || data.EMAIL,
        role: d.ROLE || d.role || 'User',
        userId: d.USER_ID || d.userId || d.useR_ID || '',
        userProfileId: d.USER_PROFILE_ID || d.userProfileId || d.useR_PROFILE_ID || '',
        fullName: data.FULL_NAME,
      };
      localStorage.setItem('autojob_token', authUser.token);
      localStorage.setItem('autojob_user', JSON.stringify(authUser));
      setUser(authUser);
    } else {
      throw new Error(response.message || 'Registration failed');
    }
  };

  const logout = async () => {
    try {
      await authApi.logout();
    } catch {
      // ignore
    } finally {
      localStorage.removeItem('autojob_token');
      localStorage.removeItem('autojob_user');
      setUser(null);
    }
  };

  const updateUser = (updates: Partial<AuthUser>) => {
    setUser((prev) => {
      if (!prev) return null;
      const updated = { ...prev, ...updates };
      localStorage.setItem('autojob_user', JSON.stringify(updated));
      return updated;
    });
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: !!user,
        isAdmin: user?.role === 'Admin',
        loading,
        login,
        googleLogin,
        adminLogin,
        register,
        logout,
        updateUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = (): AuthContextType => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
