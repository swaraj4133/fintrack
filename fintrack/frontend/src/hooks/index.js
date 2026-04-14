import { useState, useEffect, useCallback, useRef } from 'react';

// ── useLocalStorage ───────────────────────────────────────
// Persists state to localStorage with JSON serialisation
export function useLocalStorage(key, initialValue) {
  const [storedValue, setStoredValue] = useState(() => {
    try {
      const item = window.localStorage.getItem(key);
      return item ? JSON.parse(item) : initialValue;
    } catch {
      return initialValue;
    }
  });

  const setValue = useCallback((value) => {
    try {
      const valueToStore = value instanceof Function ? value(storedValue) : value;
      setStoredValue(valueToStore);
      window.localStorage.setItem(key, JSON.stringify(valueToStore));
    } catch (err) {
      console.warn(`useLocalStorage: failed to set "${key}"`, err);
    }
  }, [key, storedValue]);

  const removeValue = useCallback(() => {
    try {
      window.localStorage.removeItem(key);
      setStoredValue(initialValue);
    } catch {}
  }, [key, initialValue]);

  return [storedValue, setValue, removeValue];
}

// ── useDebounce ───────────────────────────────────────────
// Delays updating a value until user stops typing
export function useDebounce(value, delay = 400) {
  const [debouncedValue, setDebouncedValue] = useState(value);

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedValue(value), delay);
    return () => clearTimeout(timer);
  }, [value, delay]);

  return debouncedValue;
}

// ── useNetworkStatus ──────────────────────────────────────
// Returns true when online, false when offline
export function useNetworkStatus() {
  const [isOnline, setIsOnline] = useState(navigator.onLine);

  useEffect(() => {
    const handleOnline  = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);
    window.addEventListener('online',  handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online',  handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  return isOnline;
}

// ── useClickOutside ───────────────────────────────────────
// Calls handler when clicking outside of ref element
export function useClickOutside(ref, handler) {
  useEffect(() => {
    const listener = (e) => {
      if (!ref.current || ref.current.contains(e.target)) return;
      handler(e);
    };
    document.addEventListener('mousedown', listener);
    document.addEventListener('touchstart', listener);
    return () => {
      document.removeEventListener('mousedown', listener);
      document.removeEventListener('touchstart', listener);
    };
  }, [ref, handler]);
}

// ── useInterval ───────────────────────────────────────────
// Runs a callback on an interval, pausing when tab is hidden
export function useInterval(callback, delay) {
  const savedCallback = useRef(callback);
  useEffect(() => { savedCallback.current = callback; }, [callback]);

  useEffect(() => {
    if (delay === null) return;
    const id = setInterval(() => {
      if (!document.hidden) savedCallback.current();
    }, delay);
    return () => clearInterval(id);
  }, [delay]);
}

// ── useCurrency ───────────────────────────────────────────
// Returns current user's currency symbol from authStore
export function useCurrency() {
  // Import inline to avoid circular deps
  const { default: useAuthStore } = require('../store/authStore');
  return useAuthStore(s => s.user?.currency || '₹');
}

// ── usePageTitle ──────────────────────────────────────────
// Sets document title on mount
export function usePageTitle(title) {
  useEffect(() => {
    const prev = document.title;
    document.title = title ? `${title} — FinTrack` : 'FinTrack';
    return () => { document.title = prev; };
  }, [title]);
}
