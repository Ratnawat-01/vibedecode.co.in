import React, { createContext, useContext, useEffect, useState } from 'react';
import { toast } from 'sonner';

interface AuthContextType {
  user: any;
  loading: boolean;
  dbUser: any;
  hasAccess: boolean;
  token: string | null;
  validateCode: (code: string) => Promise<boolean>;
  joinWaitlist: (data: { name: string; occupation: string; source: string }) => Promise<string | null>;
  logout: () => void;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [token, setToken] = useState<string | null>(() => {
    const saved = sessionStorage.getItem('vbdx_access_token');
    return (saved === 'null' || saved === 'undefined') ? null : saved;
  });
  const [dbUser, setDbUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  const hasAccess = !!token;

  const refreshUser = async () => {
    if (token) {
      try {
        const response = await fetch('/api/user/profile', {
          headers: {
            'Authorization': `Bearer ${token}`
          }
        });
        if (response.ok) {
          const data = await response.json();
          setDbUser(data);
        } else if (response.status === 401) {
          const data = await response.json();
          if (data.code === 'REVOKED_ACCESS') {
            toast.error('Security Alert: Your access has been revoked. Please contact support.', { duration: 10000 });
          } else {
            toast.error('Session expired or invalid. Please re-enter your access code.');
          }
          logout();
        }
      } catch (error) {
        console.error('Error refreshing user:', error);
      }
    }
  };

  useEffect(() => {
    const init = async () => {
      if (token) {
        await refreshUser();
      }
      setLoading(false);
    };
    init();
  }, [token]);

  const validateCode = async (code: string) => {
    try {
      const response = await fetch('/api/access/validate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code })
      });

      const data = await response.json();
      if (response.ok && data.token) {
        setToken(data.token);
        sessionStorage.setItem('vbdx_access_token', data.token);
        toast.success('Access granted! You can now proceed with your analysis.');
        return true;
      } else {
        // No acknowledgment for invalid/used codes as per security requirement
        return false;
      }
    } catch (error) {
      console.error('Validation error:', error);
      return false;
    }
  };

  const joinWaitlist = async (data: { name: string; occupation: string; source: string }) => {
    try {
      const response = await fetch('/api/waitlist', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data)
      });

      const resData = await response.json();
      if (response.ok) {
        return resData.requestId;
      } else {
        toast.error(resData.error || 'Failed to join waitlist');
        return null;
      }
    } catch (error) {
      console.error('Waitlist error:', error);
      toast.error('Failed to submit request');
      return null;
    }
  };

  const logout = () => {
    setToken(null);
    setDbUser(null);
    sessionStorage.removeItem('vbdx_access_token');
  };

  return (
    <AuthContext.Provider value={{ 
      user: token ? { uid: 'access-user' } : null, 
      loading, 
      dbUser, 
      hasAccess,
      token,
      validateCode, 
      joinWaitlist,
      logout, 
      refreshUser 
    }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
