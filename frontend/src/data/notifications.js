const STORAGE_PREFIX = "bookieNotifications";
const MAX_NOTIFICATIONS = 50;

function getStorageKey() {
  const savedUser =
    localStorage.getItem("bookieUser") ||
    sessionStorage.getItem("bookieUser");

  if (!savedUser) return STORAGE_PREFIX;

  try {
    const user = JSON.parse(savedUser);
    if (typeof user.email === "string" && user.email.trim()) {
      return `${STORAGE_PREFIX}:${user.email.trim().toLowerCase()}`;
    }
  } catch (error) {
    console.error("Could not identify the account for notifications:", error);
  }

  return STORAGE_PREFIX;
}

function isValidNotification(notification) {
  return (
    notification &&
    typeof notification.id === "string" &&
    typeof notification.type === "string" &&
    typeof notification.title === "string" &&
    typeof notification.message === "string" &&
    typeof notification.createdAt === "string" &&
    !Number.isNaN(Date.parse(notification.createdAt)) &&
    typeof notification.read === "boolean"
  );
}

export function getNotifications() {
  try {
    const stored = localStorage.getItem(getStorageKey());
    if (!stored) return [];

    const notifications = JSON.parse(stored);
    if (
      !Array.isArray(notifications) ||
      notifications.some((notification) => !isValidNotification(notification))
    ) {
      throw new TypeError("Notification data must contain valid records.");
    }

    return notifications;
  } catch (error) {
    console.error("Could not read notifications from local storage:", error);
    return [];
  }
}

export function addNotification({ type, title, message }) {
  if (
    typeof type !== "string" ||
    typeof title !== "string" ||
    typeof message !== "string"
  ) {
    throw new TypeError("A notification requires a type, title, and message.");
  }

  const notification = {
    id: `${Date.now()}-${Math.random().toString(36).slice(2)}`,
    type,
    title,
    message,
    createdAt: new Date().toISOString(),
    read: false,
  };
  const nextNotifications = [
    notification,
    ...getNotifications(),
  ].slice(0, MAX_NOTIFICATIONS);

  localStorage.setItem(getStorageKey(), JSON.stringify(nextNotifications));
  return nextNotifications;
}

export function markNotificationsRead() {
  const notifications = getNotifications();
  if (!notifications.some((notification) => !notification.read)) {
    return notifications;
  }

  const readNotifications = notifications.map((notification) => ({
    ...notification,
    read: true,
  }));
  localStorage.setItem(getStorageKey(), JSON.stringify(readNotifications));
  return readNotifications;
}
