import { create } from 'zustand';
import { RolUsuario, AreaAsignada, UserSession } from '../types/auth.types';

export type { RolUsuario, AreaAsignada, UserSession };

interface AuthState {
  token: string | null;
  user: UserSession | null;
  isAuthenticated: boolean;
  setAuth: (token: string, user: UserSession) => void;
  updateCentroVidaInfo: (nombre: string, nit?: string) => void;
  logout: () => void;
}

const getStoredToken = () => localStorage.getItem('token');
const getStoredUser = (): UserSession | null => {
  const data = localStorage.getItem('user');
  if (!data) return null;
  try {
    return JSON.parse(data);
  } catch {
    return null;
  }
};

export const useAuthStore = create<AuthState>((set) => ({
  token: getStoredToken(),
  user: getStoredUser(),
  isAuthenticated: !!getStoredToken(),

  setAuth: (token, user) => {
    localStorage.setItem('token', token);
    localStorage.setItem('user', JSON.stringify(user));
    set({ token, user, isAuthenticated: true });
  },

  updateCentroVidaInfo: (nombre, nit) => {
    set((state) => {
      if (!state.user) return state;
      const updatedUser: UserSession = {
        ...state.user,
        centroVidaNombre: nombre,
        ...(nit ? { centroVidaNit: nit } : {}),
      };
      localStorage.setItem('user', JSON.stringify(updatedUser));
      return { user: updatedUser };
    });
  },

  logout: () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    set({ token: null, user: null, isAuthenticated: false });
  },
}));
