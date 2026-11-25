import * as Notifications from "expo-notifications";
import { Platform } from "react-native";

const CHANNEL = "daily-reminder";

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: false,
    shouldSetBadge: false,
  }),
});

/** Returns false when the user denies notification permission. */
export async function scheduleDailyReminder(hour: number, minute: number, title: string, body: string) {
  if (Platform.OS === "android") {
    await Notifications.setNotificationChannelAsync(CHANNEL, {
      name: title,
      // eslint-disable-next-line import/namespace -- re-exported via `export *`, which the rule can't follow
      importance: Notifications.AndroidImportance.DEFAULT,
    });
  }
  let { status } = await Notifications.getPermissionsAsync();
  if (status !== "granted") status = (await Notifications.requestPermissionsAsync()).status;
  if (status !== "granted") return false;
  await Notifications.cancelAllScheduledNotificationsAsync();
  await Notifications.scheduleNotificationAsync({
    content: { title, body },
    trigger: { type: Notifications.SchedulableTriggerInputTypes.DAILY, hour, minute, channelId: CHANNEL },
  });
  return true;
}

export const cancelReminders = () => Notifications.cancelAllScheduledNotificationsAsync();
