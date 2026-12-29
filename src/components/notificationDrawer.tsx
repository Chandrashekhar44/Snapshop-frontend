"use client";

import { MouseEvent, useEffect, useRef, useState } from "react";
import { X, CheckCheck, Bell, ShoppingBag, UserPlus, Loader2 } from "lucide-react";
import axios from "../lib/axios";
import { useRouter } from "next/navigation";
import { useMessageStore } from "@/store/messageStore";

type Notification = {
  id: string;
  type: "ORDER" | "REQUEST";
  title: string;
  description: string;
  createdAt: string;
  userId: number;
  isRead: boolean;
  status: "PENDING" | "ACCEPTED" | "DECLINED";
  entityId?: string | null;
  entityType?: string | null;
  actionUrl?: string | null;
};

type ActionResult = { ok: boolean; message?: string };

interface NotificationDrawerProps {
  open: boolean;
  onClose: () => void;
  onUnreadChange: (value: boolean) => void;
}

const FILTERS = [
  ["ALL", "All"],
  ["UNREAD", "Unread"],
  ["REQUEST", "Requests"],
  ["ORDER", "Orders"],
] as const;

export default function NotificationDrawer({ open, onClose, onUnreadChange }: NotificationDrawerProps) {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(false);
  const [filter, setFilter] = useState<(typeof FILTERS)[number][0]>("ALL");

  const router = useRouter();
  const { setActiveConversationId } = useMessageStore();

  // Keep the latest parent callback without re-running effects for it.
  const onUnreadChangeRef = useRef(onUnreadChange);
  onUnreadChangeRef.current = onUnreadChange;

  const unreadCount = notifications.filter((n) => !n.isRead).length;
  const visible = notifications.filter((n) =>
    filter === "ALL" ? true : filter === "UNREAD" ? !n.isRead : n.type === filter
  );

  useEffect(() => {
    onUnreadChangeRef.current(notifications.some((n) => !n.isRead));
  }, [notifications]);

  // Fetch notifications when the drawer opens.
  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    setLoading(true);

    axios
      .get("/api/notifications")
      .then((response) => {
        if (cancelled) return;
        const data = response.data?.data?.notifications;
        setNotifications(Array.isArray(data) ? data : []);
      })
      .catch((error) => {
        if (cancelled) return;
        console.error("Failed to fetch notifications:", error);
        setNotifications([]);
      })
      .finally(() => !cancelled && setLoading(false));

    return () => {
      cancelled = true;
    };
  }, [open]);

  // Close drawer on Escape.
  useEffect(() => {
    if (!open) return;
    const handleEscape = (event: KeyboardEvent) => event.key === "Escape" && onClose();
    document.addEventListener("keydown", handleEscape);
    return () => document.removeEventListener("keydown", handleEscape);
  }, [open, onClose]);

  const update = (id: string, changes: Partial<Notification>) =>
    setNotifications((previous) => previous.map((n) => (n.id === id ? { ...n, ...changes } : n)));

  const markAllAsRead = async () => {
    try {
      await axios.patch("/api/notifications/read-all");
      setNotifications((previous) => previous.map((n) => ({ ...n, isRead: true })));
    } catch (error) {
      console.error("Failed to mark notifications as read:", error);
    }
  };

  const markAsRead = async (id: string) => {
    try {
      await axios.patch(`/api/notifications/${id}/read`);
      update(id, { isRead: true });
    } catch (error) {
      console.error("Failed to mark notification as read:", error);
    }
  };

  // The backend GET endpoint finds or creates the conversation. No POST fallback.
  const resolveConversationId = async (data: any): Promise<string | null> => {
    if (data?.conversationId) return String(data.conversationId);

    const buyerId = Number(data?.buyerUserId);
    const sellerId = Number(data?.sellerUserId);
    if (!Number.isInteger(buyerId) || !Number.isInteger(sellerId) || buyerId <= 0 || sellerId <= 0 || buyerId === sellerId) {
      console.error("Invalid buyer/seller IDs in accept response:", data);
      return null;
    }

    const response = await axios.get("/api/messages/conversations/find", {
      params: { buyerId, sellerId },
      withCredentials: true,
    });
    const id = response.data?.id ?? response.data?.conversation?.id ?? response.data?.data?.id;
    if (!id) console.error("Conversation ID missing from response:", response.data);
    return id ? String(id) : null;
  };

  const handleAccept = async (id: string): Promise<ActionResult> => {
    let response;
    try {
      response = await axios.patch(`/api/notifications/${id}/accepts`, {}, { withCredentials: true });
    } catch (error: any) {
      console.error("Failed to accept request:", error);
      return {
        ok: false,
        message:
          error.response?.data?.message === "Request already accepted"
            ? "Order has already been accepted by another seller"
            : "Failed to accept request",
      };
    }

    update(id, { status: response.data?.notification?.status ?? "ACCEPTED", isRead: true });

    const failed = { ok: false, message: "Request accepted, but the conversation could not be opened" };
    try {
      const conversationId = await resolveConversationId(response.data);
      if (!conversationId) return failed;
      setActiveConversationId(Number(conversationId));
      onClose();
      router.push(`/inbox?conversationId=${conversationId}`);
      return { ok: true };
    } catch (error) {
      console.error("Failed to open conversation:", error);
      return failed;
    }
  };

  const handleDecline = async (id: string): Promise<ActionResult> => {
    try {
      const response = await axios.patch(`/api/notifications/${id}/decline`);
      update(id, { status: response.data?.notification?.status ?? "DECLINED", isRead: true });
      return { ok: true };
    } catch (error) {
      console.error("Failed to decline request:", error);
      return { ok: false, message: "Failed to decline request" };
    }
  };

  return (
    <>
      <style>{`
        @keyframes nd-in { from { opacity: 0; transform: translateX(32px) } to { opacity: 1; transform: none } }
        @keyframes nd-ring { 0%, 70%, 100% { transform: rotate(0) } 75%, 85% { transform: rotate(14deg) } 80%, 90% { transform: rotate(-14deg) } }
        .nd-in { animation: nd-in .45s cubic-bezier(.22,1,.36,1) both }
        .nd-ring { animation: nd-ring 3s ease-in-out infinite; transform-origin: top center }
        @media (prefers-reduced-motion: reduce) { .nd * { animation: none !important; transition: none !important } }
      `}</style>

      <div
        onClick={onClose}
        className={`fixed inset-0 z-40 bg-[#0A1A44]/40 backdrop-blur-sm transition-opacity duration-300 ${
          open ? "opacity-100" : "pointer-events-none opacity-0"
        }`}
      />

      <aside
        role="dialog"
        aria-label="Notifications"
        className={`nd fixed right-0 top-0 z-50 flex h-dvh w-full flex-col overflow-hidden bg-[#f4f8ff] text-black shadow-2xl transition-all duration-300 ease-out sm:w-[430px] sm:rounded-l-3xl ${
          open ? "visible translate-x-0" : "invisible translate-x-full"
        }`}
      >
        <header className="bg-[#0A1A44] px-5 pb-4 pt-[max(1.25rem,env(safe-area-inset-top))] text-white">
          <div className="flex items-center gap-3">
            <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-white/15">
              <Bell size={22} className={unreadCount > 0 ? "nd-ring" : ""} />
            </span>
            <div className="min-w-0 flex-1">
              <h2 className="text-lg font-bold">Notifications</h2>
              <p className="text-xs text-blue-100">
                {unreadCount > 0 ? `${unreadCount} new` : "Stay updated with your latest activity"}
              </p>
            </div>
            <button onClick={onClose} aria-label="Close notifications" className="rounded-full p-2 transition hover:rotate-90 hover:bg-white/15">
              <X size={20} />
            </button>
          </div>

          <div className="mt-4 flex gap-2 overflow-x-auto">
            {FILTERS.map(([key, label]) => (
              <button
                key={key}
                onClick={() => setFilter(key)}
                aria-pressed={filter === key}
                className={`shrink-0 rounded-full px-4 py-2 text-xs font-semibold transition active:scale-95 ${
                  filter === key ? "bg-white text-[#0A1A44]" : "bg-white/10 hover:bg-white/20"
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </header>

        <div className="flex items-center justify-between px-5 py-3">
          <span className="text-sm font-semibold">Recent notifications</span>
          {unreadCount > 0 && (
            <button onClick={markAllAsRead} className="flex items-center gap-1.5 text-xs font-semibold text-[#1E3A8A] hover:underline">
              <CheckCheck size={15} /> Mark all as read
            </button>
          )}
        </div>

        <div className="flex-1 space-y-3 overflow-y-auto px-4 pb-4">
          {loading ? (
            <div role="status" aria-label="Loading notifications" className="space-y-3">
              {[1, 2, 3, 4].map((i) => (
                <div key={i} className="h-24 animate-pulse rounded-2xl bg-white" />
              ))}
            </div>
          ) : visible.length === 0 ? (
            <div className="nd-in flex flex-col items-center px-6 py-20 text-center">
              <span className="flex h-20 w-20 items-center justify-center rounded-full bg-blue-100 text-[#0A1A44]">
                <Bell size={30} className="nd-ring" />
              </span>
              <h3 className="mt-4 font-bold">No notifications</h3>
              <p className="mt-1 text-sm text-slate-600">
                {notifications.length === 0
                  ? "You're all caught up. New notifications will appear here."
                  : "Nothing matches this filter."}
              </p>
            </div>
          ) : (
            visible.map((notification, i) => (
              <NotificationItem
                key={notification.id}
                index={i}
                notification={notification}
                onRead={markAsRead}
                onAccept={handleAccept}
                onDecline={handleDecline}
                onNavigate={(url) => {
                  onClose();
                  router.push(url);
                }}
              />
            ))
          )}
        </div>

        <div className="border-t border-blue-100 bg-white p-4">
          <button
            onClick={() => setFilter("ALL")}
            className="w-full rounded-full bg-[#0A1A44] py-3 text-sm font-semibold text-white transition hover:bg-black active:scale-[0.98]"
          >
            View all notifications
          </button>
        </div>
      </aside>
    </>
  );
}

function NotificationItem({
  notification,
  index,
  onRead,
  onAccept,
  onDecline,
  onNavigate,
}: {
  notification: Notification;
  index: number;
  onRead: (id: string) => void;
  onAccept: (id: string) => Promise<ActionResult>;
  onDecline: (id: string) => Promise<ActionResult>;
  onNavigate: (url: string) => void;
}) {
  const isRequest = notification.type === "REQUEST";
  const [actionError, setActionError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const Icon = notification.type === "ORDER" ? ShoppingBag : isRequest ? UserPlus : Bell;

  const open = () => {
    if (!notification.isRead) onRead(notification.id);
    if (!isRequest) onNavigate("/dashboard");
  };

  const act = async (e: MouseEvent, action: (id: string) => Promise<ActionResult>) => {
    e.stopPropagation();
    if (submitting) return;
    setActionError("");
    setSubmitting(true);
    const result = await action(notification.id);
    if (!result.ok) setActionError(result.message ?? "Something went wrong");
    setSubmitting(false);
  };

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={open}
      onKeyDown={(e) => e.key === "Enter" && e.target === e.currentTarget && open()}
      style={{ animationDelay: `${Math.min(index, 8) * 60}ms` }}
      className={`nd-in relative flex cursor-pointer gap-3 rounded-2xl bg-white p-4 ring-1 transition-shadow hover:shadow-lg hover:shadow-blue-900/10 ${
        notification.isRead ? "ring-slate-200" : "ring-blue-300"
      }`}
    >
      <span
        className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl ${
          notification.isRead ? "bg-blue-50 text-[#0A1A44]" : "bg-[#0A1A44] text-white"
        }`}
      >
        <Icon size={19} />
      </span>

      <div className="min-w-0 flex-1">
        <p className="pr-4 text-sm font-bold">{notification.title}</p>
        <p className="mt-1 break-words text-sm text-slate-600">{notification.description}</p>
        <p className="mt-2 text-xs text-slate-500">{new Date(notification.createdAt).toLocaleString()}</p>

        {isRequest && notification.status === "PENDING" && (
          <div className="mt-3 flex gap-2">
            <button
              onClick={(e) => act(e, onAccept)}
              disabled={submitting}
              className="flex items-center gap-1.5 rounded-full bg-[#0A1A44] px-5 py-2 text-xs font-semibold text-white transition hover:bg-black active:scale-95 disabled:opacity-60"
            >
              {submitting && <Loader2 size={13} className="animate-spin" />}
              {submitting ? "Please wait..." : "Accept"}
            </button>
            <button
              onClick={(e) => act(e, onDecline)}
              disabled={submitting}
              className="rounded-full px-5 py-2 text-xs font-semibold ring-1 ring-slate-300 transition hover:bg-slate-100 active:scale-95 disabled:opacity-60"
            >
              Decline
            </button>
          </div>
        )}

        {actionError && <p role="alert" className="mt-2 text-xs text-red-600">{actionError}</p>}

        {isRequest && notification.status !== "PENDING" && (
          <p
            className={`nd-in mt-3 inline-block rounded-full px-3 py-1.5 text-xs font-semibold ${
              notification.status === "ACCEPTED" ? "bg-blue-100 text-[#0A1A44]" : "bg-slate-200 text-slate-700"
            }`}
          >
            {notification.status === "ACCEPTED" ? "Request Accepted" : "Request Declined"}
          </p>
        )}
      </div>

      {!notification.isRead && (
        <span className="absolute right-3 top-3 flex h-2.5 w-2.5">
          <span className="absolute h-full w-full animate-ping rounded-full bg-blue-500 opacity-60" />
          <span className="relative h-2.5 w-2.5 rounded-full bg-blue-600" />
        </span>
      )}
    </div>
  );
}