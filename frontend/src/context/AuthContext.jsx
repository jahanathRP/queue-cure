import React, { createContext, useState, useEffect } from 'react';
import API from '../services/api';

export const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const checkUser = async () => {
      const token = localStorage.getItem('token');
      if (token) {
        try {
          const res = await API.get('/auth/me');
          if (res.data.success) {
            setUser(res.data.user);
            setProfile(res.data.profile);
          } else {
            logout();
          }
        } catch (error) {
          console.error('Session verify failed:', error);
          logout();
        }
      }
      setLoading(false);
    };

    checkUser();
  }, []);

  const loginUser = async (email, password) => {
    try {
      const res = await API.post('/auth/login', { email, password });
      if (res.data.success) {
        localStorage.setItem('token', res.data.token);
        setUser(res.data.user);
        setProfile(res.data.profile);
        return { success: true, role: res.data.user.role };
      }
      return { success: false, error: 'Authentication failed.' };
    } catch (error) {
      return {
        success: false,
        error: error.response?.data?.error || 'Invalid credentials provided'
      };
    }
  };

  const registerDoctor = async (doctorData) => {
    try {
      const res = await API.post('/auth/register/doctor', doctorData);
      if (res.data.success) {
        localStorage.setItem('token', res.data.token);
        setUser(res.data.user);
        setProfile(res.data.doctorProfile);
        return { success: true, role: 'doctor' };
      }
      return { success: false, error: 'Registration failed.' };
    } catch (error) {
      return {
        success: false,
        error: error.response?.data?.error || 'Registration failed'
      };
    }
  };

  const registerPatient = async (patientData) => {
    try {
      const res = await API.post('/auth/register/patient', patientData);
      if (res.data.success) {
        localStorage.setItem('token', res.data.token);
        setUser(res.data.user);
        setProfile(res.data.patientProfile);
        return { success: true, role: 'patient' };
      }
      return { success: false, error: 'Registration failed.' };
    } catch (error) {
      return {
        success: false,
        error: error.response?.data?.error || 'Registration failed'
      };
    }
  };

  const logout = () => {
    localStorage.removeItem('token');
    setUser(null);
    setProfile(null);
  };

  return (
    <AuthContext.Provider value={{
      user,
      profile,
      loading,
      loginUser,
      registerDoctor,
      registerPatient,
      logout,
      isAuthenticated: !!user,
      isDoctor: user?.role === 'doctor',
      isPatient: user?.role === 'patient'
    }}>
      {children}
    </AuthContext.Provider>
  );
};
