import AsyncStorage from '@react-native-async-storage/async-storage';
import { createAsyncThunk, createSlice, PayloadAction } from '@reduxjs/toolkit';
import { api, getCleanErrorMessage } from '../../constants/api';
import { Product, User } from '../../constants/types';

export type PendingCommerceAction = {
  type: 'ADD_TO_CART' | 'BUY_NOW' | 'WISHLIST';
  productId: string;
  product?: Product;
  quantity?: number;
} | null;

type AuthState = {
  user: User | null;
  token: string | null;
  loading: boolean;
  restoring: boolean;
  error: string | null;
  pendingAction: PendingCommerceAction;
};

const initialState: AuthState = {
  user: null,
  token: null,
  loading: false,
  restoring: true,
  error: null,
  pendingAction: null
};

const setTokenHeader = (token: string | null) => {
  if (token) {
    api.defaults.headers.common.Authorization = `Bearer ${token}`;
  } else {
    delete api.defaults.headers.common.Authorization;
  }
};

export const restoreSession = createAsyncThunk('auth/restoreSession', async () => {
  try {
    const raw = await AsyncStorage.getItem('auth_session');
    if (!raw) return null;

    let session: { token: string; user: User } | null = null;
    try {
      session = JSON.parse(raw) as { token: string; user: User };
    } catch {
      await AsyncStorage.removeItem('auth_session');
      return null;
    }

    if (!session || !session.token) return null;

    setTokenHeader(session.token);
    try {
      const response = await api.get('/auth/me');
      const refreshed = { token: session.token, user: response.data.data as User };
      await AsyncStorage.setItem('auth_session', JSON.stringify(refreshed));
      return refreshed;
    } catch (err: any) {
      if (err?.response?.status === 401) {
        await AsyncStorage.removeItem('auth_session');
        setTokenHeader(null);
        return null;
      }
      // Keep user logged in across temporary network/server errors
      return session;
    }
  } catch {
    return null;
  }
});

export const login = createAsyncThunk(
  'auth/login',
  async (payload: { email: string; password: string }, { rejectWithValue }) => {
    try {
      const res = await api.post('/auth/login', { ...payload, email: payload.email.trim().toLowerCase() });
      const session = res.data.data as { token: string; user: User };
      setTokenHeader(session.token);
      await AsyncStorage.setItem('auth_session', JSON.stringify(session));
      return session;
    } catch (error: any) {
      const cleanMessage = getCleanErrorMessage(error, 'Invalid email or password. Please verify your credentials.');
      return rejectWithValue(cleanMessage);
    }
  }
);

export const register = createAsyncThunk(
  'auth/register',
  async (
    payload: {
      name: string;
      email: string;
      password?: string;
      role: 'buyer' | 'seller';
      companyName?: string;
      phone?: string;
      otp: string;
    },
    { rejectWithValue }
  ) => {
    try {
      const res = await api.post('/auth/register', payload);
      const session = res.data.data as { token: string; user: User };
      setTokenHeader(session.token);
      await AsyncStorage.setItem('auth_session', JSON.stringify(session));
      return session;
    } catch (error: any) {
      const status = error?.response?.status;
      const message = error?.response?.data?.message;
      if (status === 409) return rejectWithValue('Email already registered. Please sign in instead.');
      if (status === 400 && message?.toLowerCase().includes('otp')) return rejectWithValue('The verification code is incorrect or expired.');
      const cleanMessage = getCleanErrorMessage(error, 'Unable to create your account. Please try again.');
      return rejectWithValue(cleanMessage);
    }
  }
);

export const verifyOtp = createAsyncThunk(
  'auth/verifyOtp',
  async (payload: { email: string; otp: string }, { rejectWithValue }) => {
    try {
      await api.post('/auth/verify-otp', payload);
      return true;
    } catch (error: any) {
      const cleanMessage = getCleanErrorMessage(error, 'The verification code is incorrect.');
      return rejectWithValue(cleanMessage);
    }
  }
);

export const registerPushToken = createAsyncThunk(
  'auth/registerPushToken',
  async (payload: { expoPushToken: string }, { rejectWithValue }) => {
    try {
      await api.post('/auth/push-token', payload);
      return payload.expoPushToken;
    } catch (error: any) {
      return rejectWithValue(error?.response?.data?.message || 'Failed to register push token');
    }
  }
);

export const logout = createAsyncThunk('auth/logout', async () => {
  await AsyncStorage.removeItem('auth_session');
  setTokenHeader(null);
});

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    setPendingAction: (state, action: PayloadAction<PendingCommerceAction>) => {
      state.pendingAction = action.payload;
    },
    clearPendingAction: (state) => {
      state.pendingAction = null;
    },
    clearAuthError: (state) => {
      state.error = null;
    }
  },
  extraReducers: (builder) => {
    builder
      .addCase(restoreSession.fulfilled, (state, action) => {
        state.restoring = false;
        state.user = action.payload?.user || null;
        state.token = action.payload?.token || null;
      })
      .addCase(restoreSession.rejected, (state) => {
        state.restoring = false;
      })
      .addCase(login.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(login.fulfilled, (state, action) => {
        state.loading = false;
        state.user = action.payload.user;
        state.token = action.payload.token;
        state.error = null;
      })
      .addCase(login.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
      })
      .addCase(register.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(register.fulfilled, (state, action) => {
        state.loading = false;
        state.user = action.payload.user;
        state.token = action.payload.token;
        state.error = null;
      })
      .addCase(register.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
      })
      .addCase(logout.fulfilled, (state) => {
        state.user = null;
        state.token = null;
        state.error = null;
        state.pendingAction = null;
      });
  }
});

export const { setPendingAction, clearPendingAction, clearAuthError } = authSlice.actions;
export default authSlice.reducer;
