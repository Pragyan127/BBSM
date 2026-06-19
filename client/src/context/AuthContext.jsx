import React, { createContext, useContext, useEffect, useReducer } from 'react';
import { api } from '../lib/api.js';

const AuthContext = createContext(null);

const initialState = { user: null, loading: true };

function reducer(state, action) {
  switch (action.type) {
    case 'SET_USER':
      return { ...state, user: action.payload, loading: false };
    case 'CLEAR':
      return { user: null, loading: false };
    case 'DONE_LOADING':
      return { ...state, loading: false };
    default:
      return state;
  }
}

export function AuthProvider({ children }) {
  const [state, dispatch] = useReducer(reducer, initialState);

  useEffect(() => {
    api
      .get('/auth/me')
      .then(({ data }) => dispatch({ type: 'SET_USER', payload: data.data.user }))
      .catch(() => dispatch({ type: 'DONE_LOADING' }));
  }, []);

  const login = async (email, password) => {
    const { data } = await api.post('/auth/login', { email, password });
    if (data.data.accessToken) {
      localStorage.setItem('accessToken', data.data.accessToken);
    }
    dispatch({ type: 'SET_USER', payload: data.data.user });
    return data.data.user;
  };

  const register = async (payload) => {
    const { data } = await api.post('/auth/register', payload);
    return data.data.user;
  };

  const logout = async () => {
    await api.post('/auth/logout').catch(() => {});
    localStorage.removeItem('accessToken');
    dispatch({ type: 'CLEAR' });
  };

  const setUser = (user) => dispatch({ type: 'SET_USER', payload: user });

  return (
    <AuthContext.Provider value={{ ...state, login, register, logout, setUser }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) { throw new Error('useAuth must be used within AuthProvider'); }
  return ctx;
};
