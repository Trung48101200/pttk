type NotifyType = "success" | "error" | "info";

// Không dùng Notification API nữa để luôn hiển thị dạng dialog popup
const showBrowserNotification = (_title: string, _body: string) => {
  return false;
};

export const notify = (message: string, type: NotifyType = "info") => {
  const title = "Reuse Market";
  const delivered = showBrowserNotification(title, message);
  if (delivered) return;
  if (typeof window !== "undefined") {
    // Hiển thị dạng dialog popup đồng nhất trên tất cả các trang
    window.alert(message);
  }
};

export const requestNotificationPermission = () => {
  if (typeof window === "undefined") return;
  if (!("Notification" in window)) return;
  if (Notification.permission === "default") {
    Notification.requestPermission().catch(() => {
      /* ignore */
    });
  }
};

