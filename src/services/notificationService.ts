import { Platform } from 'react-native';
import Constants from 'expo-constants';
import * as Device from 'expo-device';
import type * as NotificationsModule from 'expo-notifications';

export const isExpoGo =
  (Constants.appOwnership ||
    (Constants as unknown as { executionEnvironment?: string }).executionEnvironment) === 'expo';

export type NotificationChannelId = 'delivery' | 'orders' | 'offers' | 'payments' | 'chat' | 'default';

export type NotificationPayloadData = {
  notificationId?: string;
  type?: string;
  screen?: string | null;
  orderId?: string | null;
  productId?: string | null;
  category?: string | null;
  status?: string | null;
  trackingLocation?: string | null;
  [key: string]: unknown;
};

let notifications: typeof NotificationsModule | null | undefined;
let channelsConfigured = false;

export const resolveNotificationChannel = (type?: string, explicitChannel?: NotificationChannelId): NotificationChannelId => {
  if (explicitChannel) return explicitChannel;
  switch (type) {
    case 'delivery':
      return 'delivery';
    case 'order':
      return 'orders';
    case 'offer':
    case 'stock':
    case 'reorder':
      return 'offers';
    case 'payment':
      return 'payments';
    case 'chat':
      return 'chat';
    default:
      return 'default';
  }
};

/**
 * Safely loads expo-notifications and configures foreground notification bar behavior.
 */
const getNotifications = (): typeof NotificationsModule | null => {
  if (notifications === undefined) {
    try {
      notifications = require('expo-notifications') as typeof NotificationsModule;
      if (notifications?.setNotificationHandler) {
        notifications.setNotificationHandler({
          handleNotification: async () => ({
            shouldShowBanner: true,
            shouldShowList: true,
            shouldPlaySound: true,
            shouldSetBadge: true
          })
        });
      }
    } catch (err: any) {
      console.warn('[Notifications] Initialization skipped:', err?.message || err);
      notifications = null;
    }
  }

  return notifications;
};

export const ensureNotificationChannels = async (): Promise<void> => {
  if (channelsConfigured || Platform.OS !== 'android') return;

  const Notifications = getNotifications();
  if (!Notifications?.setNotificationChannelAsync) return;

  const channels: Array<{
    id: NotificationChannelId;
    name: string;
    description: string;
    importance: NotificationsModule.AndroidImportance;
    lightColor: string;
  }> = [
    {
      id: 'delivery',
      name: 'Delivery & Live Tracking',
      description: 'Live shipment dispatch, delivery location, ETA, and delivered alerts',
      importance: Notifications.AndroidImportance.MAX,
      lightColor: '#16A34A'
    },
    {
      id: 'orders',
      name: 'Order Updates',
      description: 'Order placement, packing, confirmation, and cancellation updates',
      importance: Notifications.AndroidImportance.MAX,
      lightColor: '#1D4ED8'
    },
    {
      id: 'offers',
      name: 'Offers, Deals & Restocks',
      description: 'Wholesale discounts, price drops, flash offers, and back-in-stock alerts',
      importance: Notifications.AndroidImportance.HIGH,
      lightColor: '#D97706'
    },
    {
      id: 'payments',
      name: 'Payments & Invoices',
      description: 'Payment confirmations and balance updates',
      importance: Notifications.AndroidImportance.HIGH,
      lightColor: '#0F172A'
    },
    {
      id: 'chat',
      name: 'Order Support Chat',
      description: 'New messages from buyers, sellers, and AP Enterprises support',
      importance: Notifications.AndroidImportance.MAX,
      lightColor: '#1D4ED8'
    },
    {
      id: 'default',
      name: 'General Updates',
      description: 'Important announcements from AP Enterprises',
      importance: Notifications.AndroidImportance.HIGH,
      lightColor: '#1D4ED8'
    }
  ];

  try {
    await Promise.all(
      channels.map((ch) =>
        Notifications.setNotificationChannelAsync(ch.id, {
          name: ch.name,
          description: ch.description,
          importance: ch.importance,
          vibrationPattern: [0, 250, 250, 250],
          lightColor: ch.lightColor,
          sound: 'default',
          enableVibrate: true,
          showBadge: true
        })
      )
    );
    channelsConfigured = true;
  } catch (err: any) {
    console.warn('[Notifications] Android channel setup warning:', err?.message || err);
  }
};

export const ensureNotificationPermissions = async (): Promise<boolean> => {
  try {
    const Notifications = getNotifications();
    if (!Notifications) return false;

    const { status: existingStatus } = await Notifications.getPermissionsAsync();
    let finalStatus = existingStatus;

    if (existingStatus !== 'granted') {
      const { status } = await Notifications.requestPermissionsAsync();
      finalStatus = status;
    }

    return finalStatus === 'granted';
  } catch (err: any) {
    console.warn('[Notifications] Permission check skipped:', err?.message || err);
    return false;
  }
};

export const registerForPushNotificationsAsync = async (): Promise<string | null> => {
  try {
    const Notifications = getNotifications();
    if (!Notifications) return null;

    await ensureNotificationChannels();
    const granted = await ensureNotificationPermissions();
    if (!granted) return null;

    if (!Device.isDevice) {
      return null;
    }

    // Expo Go on Android removed remote FCM push tokens in SDK 53+; local notifications still work.
    if (isExpoGo && Platform.OS === 'android') {
      return null;
    }

    const projectId =
      (Constants.expoConfig as { extra?: { eas?: { projectId?: string } } } | null)?.extra?.eas
        ?.projectId ||
      (Constants as unknown as { easConfig?: { projectId?: string } }).easConfig?.projectId ||
      'dc96537a-5ea1-4e75-8dc8-8247a0a103a2';

    const token = await Notifications.getExpoPushTokenAsync({ projectId });
    return token?.data || null;
  } catch (error: any) {
    console.warn('[Push Token] Registration skipped safely:', error?.message || error);
    return null;
  }
};

export const sendLocalNotification = async (
  title: string,
  body: string,
  data: NotificationPayloadData = {},
  channelId?: NotificationChannelId
) => {
  try {
    const Notifications = getNotifications();
    if (!Notifications) return;

    await ensureNotificationChannels();
    const targetChannel = resolveNotificationChannel(
      typeof data?.type === 'string' ? data.type : undefined,
      channelId
    );

    await Notifications.scheduleNotificationAsync({
      content: {
        title,
        body,
        data,
        sound: 'default'
      },
      trigger: Platform.OS === 'android' ? { channelId: targetChannel } : null
    });
  } catch (error: any) {
    console.warn('[Local Notification] Skipped safely:', error?.message || error);
  }
};

export const subscribeToNotificationEvents = ({
  onReceive,
  onTap
}: {
  onReceive?: (data: NotificationPayloadData) => void;
  onTap?: (data: NotificationPayloadData) => void;
}): (() => void) => {
  const Notifications = getNotifications();
  if (!Notifications) return () => {};

  const receiveSub = Notifications.addNotificationReceivedListener?.((notification) => {
    const rawData = (notification?.request?.content?.data || {}) as NotificationPayloadData;
    onReceive?.(rawData);
  });

  const responseSub = Notifications.addNotificationResponseReceivedListener?.((response) => {
    const rawData = (response?.notification?.request?.content?.data || {}) as NotificationPayloadData;
    onTap?.(rawData);
  });

  // Handle cold-start tap when app was killed and opened from the notification bar
  if (Notifications.getLastNotificationResponseAsync) {
    Notifications.getLastNotificationResponseAsync()
      .then((response) => {
        if (response?.notification?.request?.content?.data) {
          onTap?.(response.notification.request.content.data as NotificationPayloadData);
        }
      })
      .catch(() => {});
  }

  return () => {
    receiveSub?.remove();
    responseSub?.remove();
  };
};
