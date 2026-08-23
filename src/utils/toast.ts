export type ToastType = 'success' | 'error' | 'warning' | 'info';

type ToastPayload = {
  message: string;
  type?: ToastType;
  title?: string;
};

type ToastListener = (payload: ToastPayload) => void;

const listeners = new Set<ToastListener>();

let lastToastMessage = '';
let lastToastType: ToastType = 'info';
let lastToastTime = 0;

const sanitizeToastMessage = (rawMessage: string, type: ToastType): string => {
  if (!rawMessage || typeof rawMessage !== 'string') {
    return type === 'error' ? 'Unable to complete request. Please try again.' : '';
  }
  const clean = rawMessage.trim();
  const lower = clean.toLowerCase();

  // If technical error artifacts are detected in a toast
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
    return 'Unable to complete request. Please try again.';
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

export const toast = {
  show(message: string, type: ToastType = 'info', title?: string) {
    const cleanMessage = sanitizeToastMessage(message, type);
    if (!cleanMessage) return;

    const now = Date.now();
    // Prevent duplicate/stacked toasts within 2 seconds
    if (cleanMessage === lastToastMessage && type === lastToastType && now - lastToastTime < 2000) {
      return;
    }

    lastToastMessage = cleanMessage;
    lastToastType = type;
    lastToastTime = now;

    listeners.forEach((listener) => listener({ message: cleanMessage, type, title }));
  },
  success(message: string, title?: string) {
    this.show(message, 'success', title);
  },
  error(message: string, title?: string) {
    this.show(message, 'error', title || 'Action Notice');
  },
  info(message: string, title?: string) {
    this.show(message, 'info', title);
  },
  warning(message: string, title?: string) {
    this.show(message, 'warning', title);
  },
  subscribe(listener: ToastListener) {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  }
};
