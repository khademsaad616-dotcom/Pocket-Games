import * as Notifications from "expo-notifications";
import * as Device from "expo-device";
import { Platform } from "react-native";
Notifications.setNotificationHandler({ handleNotification: async () => ({ shouldShowAlert: true, shouldPlaySound: true, shouldSetBadge: false }) });
export async function configureOfflineReminders(enabled) {
  try {
    await Notifications.cancelAllScheduledNotificationsAsync();
    if (!enabled) return true;
    if (Device.isDevice || Platform.OS === "android") {
      const { status: ex } = await Notifications.getPermissionsAsync();
      let st = ex;
      if (ex !== "granted") { const { status } = await Notifications.requestPermissionsAsync(); st = status; }
      if (st !== "granted") return false;
    }
    await Notifications.scheduleNotificationAsync({
      content: { title: "Pocket Games — Time for a Quick Match!", body: "32 offline games are ready! Beat your high score now.", sound: true },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL, seconds: 43200, repeats: true }
    });
    return true;
  } catch (e) { return false; }
}