import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import { IngredientWithExpiry } from '../types/fridgely';

const EXPIRY_CHANNEL_ID = 'fridgely-expiry-alerts';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

export async function configureNotificationChannel(): Promise<void> {
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync(EXPIRY_CHANNEL_ID, {
      name: 'Expiry Reminders',
      importance: Notifications.AndroidImportance.HIGH,
      vibrationPattern: [0, 250, 250, 250],
    });
  }
}

export async function requestNotificationPermission(): Promise<boolean> {
  await configureNotificationChannel();
  const current = await Notifications.getPermissionsAsync();
  if (current.granted) return true;

  const requested = await Notifications.requestPermissionsAsync();
  return requested.granted;
}

export async function syncExpiryReminders(
  ingredients: IngredientWithExpiry[],
  enabled: boolean
): Promise<void> {
  await Notifications.cancelAllScheduledNotificationsAsync();

  if (!enabled) return;

  const urgentItems = ingredients.filter(
    (item) => item.expiryStatus === 'expired' || item.expiryStatus === 'soon'
  );

  if (urgentItems.length === 0) return;

  const granted = await requestNotificationPermission();
  if (!granted) return;

  const expiredCount = urgentItems.filter((i) => i.expiryStatus === 'expired').length;
  const soonCount = urgentItems.filter((i) => i.expiryStatus === 'soon').length;
  const previewNames = urgentItems
    .slice(0, 3)
    .map((i) => i.name)
    .join(', ');

  const parts: string[] = [];
  if (expiredCount > 0) parts.push(`${expiredCount} expired`);
  if (soonCount > 0) parts.push(`${soonCount} expiring soon`);

  await Notifications.scheduleNotificationAsync({
    content: {
      title: 'Fridgely Expiry Alert',
      body: `${parts.join(' · ')}: ${previewNames}`,
      data: { screen: '/inventory' },
    },
    trigger:
      Platform.OS === 'android'
        ? { type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL, seconds: 5, channelId: EXPIRY_CHANNEL_ID }
        : { type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL, seconds: 5 },
  });
}

export async function sendTestExpiryNotification(
  ingredients: IngredientWithExpiry[]
): Promise<{ ok: boolean; message: string }> {
  const granted = await requestNotificationPermission();
  if (!granted) {
    return {
      ok: false,
      message: 'Notification permission denied. Enable it in phone settings.',
    };
  }

  const urgent = ingredients.filter(
    (i) => i.expiryStatus === 'expired' || i.expiryStatus === 'soon'
  );

  const body =
    urgent.length > 0
      ? `${urgent.length} item(s) need attention: ${urgent
          .slice(0, 3)
          .map((i) => i.name)
          .join(', ')}`
      : 'All fridge items are fresh right now.';

  await Notifications.scheduleNotificationAsync({
    content: {
      title: 'Fridgely Reminder',
      body,
      data: { screen: '/inventory' },
    },
    trigger:
      Platform.OS === 'android'
        ? { type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL, seconds: 2, channelId: EXPIRY_CHANNEL_ID }
        : { type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL, seconds: 2 },
  });

  return { ok: true, message: 'Test notification scheduled.' };
}