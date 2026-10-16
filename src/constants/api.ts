import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { toast } from '../utils/toast';
import { getInstalledVersion, getInstalledVersionCode } from '../utils/appVersion';

/**
 * AP Enterprises - Centralized API Configuration & Resilient Interceptors
 * Production Vercel Backend: https://ecommerce-app-backend-blush.vercel.app/api
 */
export const PRODUCTION_API_URL = 'https://ecommerce-app-backend-blush.vercel.app/api';

export const API_BASE_URL =
  process.env.EXPO_PUBLIC_API_URL && process.env.EXPO_PUBLIC_API_URL.trim().length > 0
    ? process.env.EXPO_PUBLIC_API_URL.trim()
    : PRODUCTION_API_URL;

export const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 15000, // 15-second sensible timeout
  headers: {
    'Content-Type': 'application/json'
  }
});

/**
 * Strips technical substrings and returns polished user-facing messages.
 */
export const sanitizeErrorMessage = (msg: string, fallback: string): string => {
  if (!msg || typeof msg !== 'string') return fallback;
  const clean = msg.trim();
  const lower = clean.toLowerCase();

  // If technical error artifacts are detected
  if (
    lower.includes('[api err]') ||
    lower.includes('[api res]') ||
    lower.includes('axioserror') ||
    lower.includes('request failed with status') ||
    lower.includes('http 500') ||
    lower.includes('http 401') ||
    lower.includes('status 500') ||
    lower.includes('status 401') ||
    lower.includes('cannot reach backend at') ||
    lower.includes('at object.') ||
    lower.includes('at generator.') ||
    lower.includes('econnrefused')
  ) {
    if (lower.includes('401') || lower.includes('unauthorized') || lower.includes('invalid email') || lower.includes('invalid credentials')) {
      return 'Invalid email or password. Please verify your credentials.';
    }
    if (lower.includes('network') || lower.includes('cannot reach') || lower.includes('econnrefused')) {
      return 'Unable to connect to server. Please check your internet connection.';
    }
    return fallback;
  }

  if (
    lower === 'something went wrong' ||
    lower === 'something went wrong.' ||
    lower === 'something went wrong. please try again.' ||
    lower === 'something went wrong please try again'
  ) {
    return 'Unable to complete your request. Please try again.';
  }

  return clean;
};

/**
 * Centralized User-Friendly Error Extractor
 * Never exposes raw HTTP status codes, endpoints, Axios debug objects, or stack traces to the UI.
 */
export const getCleanErrorMessage = (
  error: any,
  fallbackMessage = 'Unable to complete your request. Please try again.'
): string => {
  if (!error) return fallbackMessage;

  if (typeof error === 'string') {
    return sanitizeErrorMessage(error, fallbackMessage);
  }

  // Network / Connection drop / Timeout
  if (!error.response) {
    if (error.code === 'ECONNABORTED' || error.message?.toLowerCase().includes('timeout')) {
      return 'Request timed out. Please check your internet connection and try again.';
    }
    if (error.message === 'Network Error' || error.code === 'ERR_NETWORK') {
      return 'Unable to connect to server. Please check your internet connection.';
    }
  }

  // Check HTTP response status codes
  const status = error.response?.status;
  if (status === 401) {
    const url = error.config?.url || '';
    if (url.includes('/auth/login')) {
      return 'Invalid email or password. Please verify your credentials.';
    }
  }

  // Check server payload message
  const serverMsg =
    error.response?.data?.message ||
    (typeof error.response?.data === 'string' ? error.response.data : '');

  if (serverMsg && typeof serverMsg === 'string') {
    return sanitizeErrorMessage(serverMsg, fallbackMessage);
  }

  if (error.message && typeof error.message === 'string') {
    return sanitizeErrorMessage(error.message, fallbackMessage);
  }

  return fallbackMessage;
};

// Request Interceptor: Attach bearer token and client app version headers
api.interceptors.request.use(
  async (config) => {
    config.headers['X-App-Version'] = getInstalledVersion();
    config.headers['X-App-Version-Code'] = String(getInstalledVersionCode());

    if (!config.headers.Authorization) {
      try {
        const raw = await AsyncStorage.getItem('auth_session');
        if (raw) {
          const session = JSON.parse(raw);
          if (session?.token) {
            config.headers.Authorization = `Bearer ${session.token}`;
          }
        }
      } catch {
        // Storage read fallback
      }
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response Interceptor: Handle 401 Expiration, Timeouts, Network Drops
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const status = error?.response?.status;
    const url = error?.config?.url || '';
    const method = error?.config?.method?.toUpperCase() || 'GET';
    const serverMessage =
      error?.response?.data?.message ||
      (typeof error?.response?.data === 'string' ? error.response.data : '');

    // Technical terminal-only logging (DEVELOPMENT ONLY)
    if (__DEV__ && status && status >= 400) {
      console.warn(`[API] ${method} ${url} (Status ${status}): ${serverMessage || error.message}`);
    }

    // Handle 401 Session Expiration on Protected routes (exclude login/register/otp)
    const isAuthRoute =
      url.includes('/auth/login') ||
      url.includes('/auth/register') ||
      url.includes('/auth/verify-otp') ||
      url.includes('/auth/send-otp');

    if (status === 401 && !isAuthRoute) {
      try {
        await AsyncStorage.removeItem('auth_session');
        delete api.defaults.headers.common.Authorization;
      } catch {
        // Safe cleanup
      }
      toast.show('Your session has expired. Please sign in again.', 'warning', 'Session Expired');
    } else if (error.code === 'ECONNABORTED' || error.message?.includes('timeout')) {
      const timeoutErr = new Error('Request timed out. Please check your connection.');
      return Promise.reject(timeoutErr);
    } else if (!error.response && error.message === 'Network Error') {
      const netErr = new Error('Cannot connect to server. Check your network.');
      return Promise.reject(netErr);
    }

    return Promise.reject(error);
  }
);
