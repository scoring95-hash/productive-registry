// Optional local browser notifications for block transitions, habit slots, and time caps

import { store } from './state.js';
import { todayKey } from './constants.js';
import { pwaManager } from './pwa.js';

export function notificationsSupported() {
  return typeof window !== 'undefined' && 'Notification' in window;
}

export function getPermissionState() {
  if (!notificationsSupported()) return 'unsupported';
  return Notification.permission;
}

export async function requestNotificationPermission() {
  if (!notificationsSupported()) return 'unsupported';
  const result = await Notification.requestPermission();
  store.data.notifications.enabled = result === 'granted';
  store.save();
  return result;
}

export function showLocalNotification(title, body, tag = 'registry-nudge') {
  if (!notificationsSupported() || Notification.permission !== 'granted') return false;
  if (!store.data.notifications.enabled) return false;
  try {
    const options = {
      body,
      tag,
      icon: './icons/icon-192.png',
      badge: './icons/icon-96.png',
      renotify: false,
    };
    if (pwaManager.swRegistration && pwaManager.swRegistration.showNotification) {
      pwaManager.swRegistration.showNotification(title, options);
    } else {
      new Notification(title, options);
    }
    return true;
  } catch {
    return false;
  }
}

export function checkScheduledReminders() {
  if (!store.data.notifications.enabled || getPermissionState() !== 'granted') return;
  const profile = store.getActiveProfile();
  if (!profile) return;

  const now = new Date();
  const hhmm = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
  const dk = todayKey(now);

  if (!store.data.notifications.firedToday[dk]) {
    store.data.notifications.firedToday = { [dk]: {} };
  }
  const fired = store.data.notifications.firedToday[dk];
  let changed = false;

  if (store.data.notifications.blockTransitions && profile.modules.blocks) {
    for (const blk of profile.blocks || []) {
      const key = `blk_${blk.id}`;
      if (blk.startTime === hhmm && !fired[key]) {
        showLocalNotification(
          `Time for ${blk.name}`,
          `Target: ${blk.targetMin} min. Open Productive Registry to start your focus timer.`,
          key
        );
        fired[key] = true;
        changed = true;
      }
    }
  }

  if (store.data.notifications.habitSlots) {
    const dayLog = profile.dailyLogs?.[dk];
    for (const hab of profile.habits || []) {
      const key = `hab_${hab.id}`;
      if (hab.slot === hhmm && !fired[key] && !dayLog?.habitDone?.[hab.id]) {
        showLocalNotification(
          `Habit Reminder: ${hab.name}`,
          'Tap to mark it complete and protect your daily rhythm.',
          key
        );
        fired[key] = true;
        changed = true;
      }
    }
  }

  if (changed) store.save(false);
}
