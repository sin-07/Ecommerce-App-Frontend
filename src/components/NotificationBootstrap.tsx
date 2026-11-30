import React, { useCallback, useEffect, useRef } from 'react';
import { AppState, AppStateStatus } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { api } from '../constants/api';
import { AppNotification } from '../constants/types';
import { useAppDispatch, useAppSelector } from '../hooks/reduxHooks';
import { queueNotificationNavigation } from '../navigation/RootNavigator';
import { registerPushToken } from '../redux/slices/authSlice';
import { fetchUnreadCount, markNotificationRead } from '../redux/slices/notificationSlice';
import {
  ensureNotificationChannels,
  ensureNotificationPermissions,
  isExpoGo,
  NotificationPayloadData,
  registerForPushNotificationsAsync,
  sendLocalNotification,
  subscribeToNotificationEvents
} from '../services/notificationService';

const SHOWN_LOCAL_IDS_KEY = 'shown_local_notif_ids_v1';

export const NotificationBootstrap: React.FC = () => {
  const dispatch = useAppDispatch();
  const { user, token } = useAppSelector((state) => state.auth);
  const hasRegisteredRef = useRef(false);
  const seededIdsRef = useRef(false);
  const shownIdsRef = useRef<Set<string>>(new Set());
  const lastHandledTapRef = useRef<string>('');

  const loadShownIds = useCallback(async () => {
    try {
      const raw = await AsyncStorage.getItem(SHOWN_LOCAL_IDS_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          shownIdsRef.current = new Set(parsed.map(String));
        }
      }
    } catch {
      // Non-fatal
    }
  }, []);

  const persistShownIds = useCallback(async () => {
    try {
      const recent = Array.from(shownIdsRef.current).slice(-100);
      await AsyncStorage.setItem(SHOWN_LOCAL_IDS_KEY, JSON.stringify(recent));
    } catch {
      // Non-fatal
    }
  }, []);

  const handleNotificationTap = useCallback(
    (data: NotificationPayloadData) => {
      if (!data) return;
      const tapKey = JSON.stringify({
        id: data.notificationId || '',
        orderId: data.orderId || '',
        productId: data.productId || '',
        category: data.category || '',
        type: data.type || '',
        screen: data.screen || ''
      });
      if (lastHandledTapRef.current === tapKey) return;
      lastHandledTapRef.current = tapKey;

      if (typeof data.notificationId === 'string' && data.notificationId) {
        void dispatch(markNotificationRead(data.notificationId));
      }
      queueNotificationNavigation(data);
    },
    [dispatch]
  );

  // Configure channels, permissions, and notification tap/receive listeners
  useEffect(() => {
    void ensureNotificationChannels();
    void ensureNotificationPermissions();
    void loadShownIds();

    const unsubscribe = subscribeToNotificationEvents({
      onReceive: () => {
        if (user && token) {
          void dispatch(fetchUnreadCount());
        }
      },
      onTap: (data) => {
        handleNotificationTap(data);
      }
    });

    return unsubscribe;
  }, [dispatch, handleNotificationTap, loadShownIds, token, user]);

  // Register Expo Push Token for APK/AAB/dev-client builds
  useEffect(() => {
    if (!user || !token || hasRegisteredRef.current) return;

    hasRegisteredRef.current = true;
    void (async () => {
      try {
        const expoPushToken = await registerForPushNotificationsAsync();
        if (expoPushToken) {
          await dispatch(registerPushToken({ expoPushToken })).unwrap();
        }
        await dispatch(fetchUnreadCount());
      } catch (err: any) {
        console.warn('[NotificationBootstrap] Push token registration skipped:', err?.message || err);
      }
    })();
  }, [dispatch, token, user]);

  // Expo Go fallback: sync new server notifications into the local mobile notification bar
  const syncUnreadToLocalBar = useCallback(async () => {
    if (!isExpoGo || !user || !token) return;

    try {
      const res = await api.get('/notifications', { params: { limit: 15 } });
      const list: AppNotification[] = res.data?.data?.notifications || [];
      const unread = list.filter((n) => !n.isRead);

      if (!seededIdsRef.current) {
        // Seed existing notifications on app launch so we only buzz for newly arriving ones
        list.forEach((n) => shownIdsRef.current.add(String(n._id)));
        seededIdsRef.current = true;
        await persistShownIds();
        await dispatch(fetchUnreadCount());
        return;
      }

      const newlyArrived = unread.filter((n) => !shownIdsRef.current.has(String(n._id)));
      if (newlyArrived.length > 0) {
        for (const item of newlyArrived.slice(0, 3)) {
          shownIdsRef.current.add(String(item._id));
          await sendLocalNotification(item.title, item.message, {
            notificationId: item._id,
            type: item.type,
            orderId: item.metadata?.orderId || null,
            productId: item.metadata?.productId || null,
            category: item.metadata?.category || null,
            screen: item.metadata?.screen || undefined,
            status: item.metadata?.status || null
          });
        }
        await persistShownIds();
      }

      await dispatch(fetchUnreadCount());
    } catch {
      // Non-fatal
    }
  }, [dispatch, persistShownIds, token, user]);

  useEffect(() => {
    if (!isExpoGo || !user || !token) return;

    void syncUnreadToLocalBar();
    const interval = setInterval(() => {
      void syncUnreadToLocalBar();
    }, 25000);

    const appStateSub = AppState.addEventListener('change', (nextState: AppStateStatus) => {
      if (nextState === 'active') {
        void syncUnreadToLocalBar();
      }
    });

    return () => {
      clearInterval(interval);
      appStateSub.remove();
    };
  }, [syncUnreadToLocalBar, token, user]);

  useEffect(() => {
    if (!user) {
      hasRegisteredRef.current = false;
      seededIdsRef.current = false;
      lastHandledTapRef.current = '';
    }
  }, [user]);

  return null;
};
