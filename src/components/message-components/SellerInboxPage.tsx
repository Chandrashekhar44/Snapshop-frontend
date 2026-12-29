"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { MessageCircle, MapPin, ShieldCheck, Zap } from "lucide-react";

import Sidebar from "@/components/message-components/Sidebar";
import ChatPanel from "@/components/message-components/ChatPanel";

import { connectSocket, socket } from "@/lib/socket";
import axios from "@/lib/axios";
import { Thread, Message } from "@/types/inbox";
import { useMessageStore } from "@/store/messageStore";
import { useAuthStore } from "@/store/authStore";

function formatMsgTime(value: string | number | Date): string {
  return new Date(value).toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default function SellerInboxPage() {
  const {
    threads,
    setThreads,
    activeConversationId,
    clearActiveConversation,
  } = useMessageStore();
  const authUser = useAuthStore((s) => s.user);
  const setAuthUser = useAuthStore((s) => s.setUser);

  const [activeId, setActiveId] = useState<number | null>(null);
  const [mobileChatOpen, setMobileChatOpen] = useState(false);
  const [threadsLoading, setThreadsLoading] = useState(true);
  const [currentUserId, setCurrentUserId] = useState<number | null>(null);

  const activeIdRef = useRef<number | null>(null);
  const currentUserIdRef = useRef<number | null>(null);

  
  useEffect(() => {
    activeIdRef.current = activeId;
  }, [activeId]);

  useEffect(() => {
    currentUserIdRef.current = currentUserId;
  }, [currentUserId]);

  const activeThread =
    threads.find((thread) => thread.id === activeId) || null;
    const activeUnread = activeThread?.unread ?? 0;
const lastIncomingId = activeThread?.messages
  .filter((m) => Number(m.senderId) !== currentUserId)
  .at(-1)?.id;

// runs when a chat opens, by click or link, and when a new message arrives in it
useEffect(() => {
  if (!activeId) return;

  setThreads((prev) =>
    prev.map((t) => (t.id === activeId && t.unread ? { ...t, unread: 0 } : t))
  );

  axios
    .get(`/api/messages/conversation/${activeId}/messages`)
    .catch((error) => console.error("Error marking as read:", error));
}, [activeId, lastIncomingId, activeUnread, setThreads]);

  const reconcileMessage = useCallback(
    (incoming: {
      id: string | number;
      conversationId: number;
      senderId: number;
      text: string;
      createdAt?: string | Date;
      clientTempId?: string;
    }) => {
      const serverId = String(incoming.id);
      const formattedTime = formatMsgTime(incoming.createdAt || Date.now());
      const convId = Number(incoming.conversationId);

      setThreads((prev) => {
        const exists = prev.some((t) => t.id === convId);
        if (!exists) return prev;

        const updated = prev.map((thread) => {
          if (thread.id !== convId) return thread;

          const existingByTempIndex = incoming.clientTempId
            ? thread.messages.findIndex(
                (m) =>
                  m.clientTempId === incoming.clientTempId ||
                  m.id === incoming.clientTempId
              )
            : -1;

          const existingByIdIndex = thread.messages.findIndex(
            (m) => String(m.id) === serverId
          );

          const serverMessage: Message = {
            id: serverId,
            senderId: Number(incoming.senderId),
            text: incoming.text,
            time: formattedTime,
            clientTempId: incoming.clientTempId,
            status: "sent",
          };

          let nextMessages: Message[];

          if (existingByTempIndex !== -1) {
            nextMessages = thread.messages.map((m, idx) =>
              idx === existingByTempIndex ? serverMessage : m
            );
          } else if (existingByIdIndex !== -1) {
            nextMessages = thread.messages.map((m, idx) =>
              idx === existingByIdIndex ? serverMessage : m
            );
          } else {
            nextMessages = [...thread.messages, serverMessage];
          }

          const isIncomingFromOther =
            currentUserIdRef.current !== null &&
            Number(incoming.senderId) !== currentUserIdRef.current;

          const isUnread =
            isIncomingFromOther && activeIdRef.current !== convId;

          return {
            ...thread,
            preview: incoming.text,
            time: formattedTime,
            unread: isUnread ? (thread.unread || 0) + 1 : thread.unread,
            messages: nextMessages,
          };
        });

        const target = updated.find((t) => t.id === convId);
        if (!target) return updated;

        return [target, ...updated.filter((t) => t.id !== convId)];
      });
    },
    [setThreads]
  );

  const fetchThreads = useCallback(async () => {
    try {
      const meRes = await axios.get("/api/auth/me", {
        withCredentials: true,
      });

      const me = meRes.data?.data;
      const numericId = Number(me?.id);

      if (!Number.isInteger(numericId) || numericId <= 0) {
        throw new Error("Unable to identify authenticated user");
      }

      setAuthUser(me);
      setCurrentUserId(numericId);
      currentUserIdRef.current = numericId;

      localStorage.setItem("userId", String(numericId));

      const res = await axios.get<Thread[]>(
        `/api/messages/seller/${numericId}`
      );

      setThreads(res.data);

      const urlConvId = Number(
        new URLSearchParams(window.location.search).get("conversationId")
      );

      if (Number.isInteger(urlConvId) && urlConvId > 0) {
        const match = res.data.find((t) => t.id === urlConvId);

        if (match && activeIdRef.current === null) {
          setActiveId(match.id);
          setMobileChatOpen(true);
        }
      }
    } catch (error) {
      console.error("Error fetching threads:", error);
    } finally {
      setThreadsLoading(false);
    }
  }, [setAuthUser, setThreads]);

  useEffect(() => {
    setThreadsLoading(true);
    fetchThreads();
  }, [fetchThreads]);

  useEffect(() => {
    if (activeConversationId && threads.length > 0) {
      const thread = threads.find((t) => t.id === activeConversationId);

      if (thread) {
        setActiveId(thread.id);
        setMobileChatOpen(true);
        clearActiveConversation();
      }
    }
  }, [activeConversationId, threads, clearActiveConversation]);

  useEffect(() => {
    if (!activeId) return;

    const joinActive = () => {
      if (socket.connected) {
        socket.emit("join_conversation", {
          conversationId: activeId,
        });
      }
    };

    joinActive();
    socket.on("connect", joinActive);

    return () => {
      socket.off("connect", joinActive);
    };
  }, [activeId]);

  useEffect(() => {
    connectSocket();

    const handleConnect = () => {
      console.log("Socket Connected");
    };

    const handlePrivateMessage = (message: any) => {
      const convId = Number(message?.conversationId);

      const hasThread = useMessageStore
        .getState()
        .threads.some((t) => t.id === convId);

      if (!hasThread) {
        fetchThreads();
        return;
      }

      reconcileMessage(message);
    };

    const handleBidMessage = (message: any) => {
      setThreads((prev) =>
        prev.map((thread) => {
          if (thread.id !== message.conversationId) {
            return thread;
          }

          return {
            ...thread,
            messages: [...thread.messages, message],
            preview: message.text,
            time: "now",
          };
        })
      );
    };

    socket.on("connect", handleConnect);
    socket.on("receive_private_message", handlePrivateMessage);
    socket.on("receive_bid_message", handleBidMessage);

    return () => {
      socket.off("connect", handleConnect);
      socket.off("receive_private_message", handlePrivateMessage);
      socket.off("receive_bid_message", handleBidMessage);
    };
  }, [fetchThreads, reconcileMessage, setThreads]);

  const handleAddThread = (thread: Thread) => {
    setThreads((prev) => {
      const exists = prev.some((t) => t.id === thread.id);

      if (exists) return prev;

      return [thread, ...prev];
    });
  };

  const handleSelect = async (id: number) => {
    setActiveId(id);
    setMobileChatOpen(true);

    connectSocket();

    socket.emit("join_conversation", {
      conversationId: id,
    });

    setThreads((prev) =>
      prev.map((t) => (t.id === id ? { ...t, unread: 0 } : t))
    );

   
  };

  const markMessageFailed = (
    threadId: number,
    clientTempId: string
  ) => {
    setThreads((prev) =>
      prev.map((t) =>
        t.id === threadId
          ? {
              ...t,
              messages: t.messages.map((m) =>
                m.clientTempId === clientTempId
                  ? { ...m, status: "failed" }
                  : m
              ),
            }
          : t
      )
    );
  };

  const emitMessageWithAck = async (
    threadId: number,
    text: string,
    clientTempId: string
  ) => {
    if (!socket.connected) {
      const connected = await new Promise<boolean>((resolve) => {
        let settled = false;

        const cleanup = () => {
          window.clearTimeout(connectionTimeout);
          socket.off("connect", handleConnect);
        };

        const finish = (success: boolean) => {
          if (settled) return;
          settled = true;
          cleanup();
          resolve(success);
        };

        const handleConnect = () => finish(true);

        const connectionTimeout = window.setTimeout(() => {
          finish(false);
        }, 10000);

        socket.once("connect", handleConnect);

        connectSocket();

        if (socket.connected) {
          finish(true);
        }
      });

      if (!connected) {
        markMessageFailed(threadId, clientTempId);
        return;
      }
    }

    let settled = false;

    const timeoutId = window.setTimeout(() => {
      if (settled) return;

      settled = true;
      markMessageFailed(threadId, clientTempId);
    }, 10000);

    socket.emit(
      "send_private_message",
      {
        conversationId: threadId,
        text,
        clientTempId,
      },
      (ack?: {
        ok: boolean;
        message?: any;
        clientTempId?: string;
      }) => {
        if (settled) return;

        settled = true;
        window.clearTimeout(timeoutId);

        if (ack?.ok && ack.message) {
          reconcileMessage({
            ...ack.message,
            clientTempId,
          });
        } else {
          markMessageFailed(threadId, clientTempId);
        }
      }
    );
  };

  const handleSend = (threadId: number, text: string) => {
    const senderId = currentUserIdRef.current;

    if (
      senderId === null ||
      !Number.isInteger(senderId) ||
      senderId <= 0
    ) {
      console.error(
        "Cannot send message: authenticated user ID is unavailable"
      );
      return;
    }

    const clientTempId = `temp-${Date.now()}-${Math.random()
      .toString(36)
      .slice(2, 8)}`;

    const optimisticMessage: Message = {
      id: clientTempId,
      clientTempId,
      senderId,
      text,
      time: formatMsgTime(Date.now()),
      status: "sending",
    };

    setThreads((prev) => {
      const updated = prev.map((t) =>
        t.id === threadId
          ? {
              ...t,
              preview: text,
              time: optimisticMessage.time,
              messages: [...t.messages, optimisticMessage],
            }
          : t
      );

      const target = updated.find((t) => t.id === threadId);
      if (!target) return updated;

      return [target, ...updated.filter((t) => t.id !== threadId)];
    });

    void emitMessageWithAck(threadId, text, clientTempId);
  };

  const handleRetryMessage = (threadId: number, message: Message) => {
    if (!message.clientTempId) return;

    const tempId = message.clientTempId;

    setThreads((prev) =>
      prev.map((t) =>
        t.id === threadId
          ? {
              ...t,
              messages: t.messages.map((m) =>
                m.clientTempId === tempId
                  ? { ...m, status: "sending" }
                  : m
              ),
            }
          : t
      )
    );

    void emitMessageWithAck(threadId, message.text, tempId);
  };

  const handleAcceptOrder = (threadId: number) => {
    const thread = threads.find((t) => t.id === threadId);

    if (!thread?.id) return;

    const currentUserId = currentUserIdRef.current;

    if (
      currentUserId === null ||
      !Number.isInteger(currentUserId) ||
      currentUserId <= 0
    ) {
      return;
    }

    socket.emit("select_seller", {
      orderId: thread.id,
      sellerId: currentUserId,
    });

    const now = new Date().toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit",
    });

    const confirmMsg: Message = {
      id: `${threadId}-accept-${Date.now()}`,
      senderId: currentUserId,
      text: "Order accepted! I'll pack it and arrive soon",
      time: now,
    };

    setThreads((prev) =>
      prev.map((t) =>
        t.id === threadId
          ? {
              ...t,
              messages: [...t.messages, confirmMsg],
              preview: "Order accepted!",
              time: "now",
            }
          : t
      )
    );
  };

    const handleBackToInbox = () => {
    setMobileChatOpen(false);
    setActiveId(null); 
  };


  return (
    <div className="flex h-[100dvh] w-full overflow-hidden bg-slate-100/70">
      <div
        className={`
          h-full w-full shrink-0 overflow-hidden
          md:block md:w-[330px] lg:w-[372px]
          ${mobileChatOpen ? "hidden" : "block"}
        `}
      >
        <Sidebar
          threads={threads}
          activeId={activeId}
          onSelect={handleSelect}
          onAddThread={handleAddThread}
          threadsLoading={threadsLoading}
        />
      </div>

      <div
        className={`
          h-full min-w-0 flex-1 overflow-hidden
          ${mobileChatOpen ? "block" : "hidden"}
          md:block
        `}
      >
        {activeThread ? (
          <ChatPanel
            key={activeThread.id}
            thread={activeThread}
            currentUserId={currentUserId}
            onSend={handleSend}
            onRetry={handleRetryMessage}
            onAcceptOrder={handleAcceptOrder}
            onBack={handleBackToInbox}
          />
        ) : (
          <EmptyState />
        )}
      </div>
    </div>
  );
}

function EmptyState() {
  const highlights = [
    {
      icon: Zap,
      label: "Real-time buyer replies",
      tone: "bg-amber-50 text-amber-600",
    },
    {
      icon: MapPin,
      label: "0.5 km proximity alerts",
      tone: "bg-emerald-50 text-emerald-600",
    },
    {
      icon: ShieldCheck,
      label: "One-tap order acceptance",
      tone: "bg-blue-50 text-blue-600",
    },
  ];

  return (
    <div
      className="hidden h-full flex-1 flex-col items-center justify-center px-6 md:flex"
      style={{
        backgroundImage:
          "radial-gradient(rgb(203 213 225 / 0.55) 1px, transparent 1px)",
        backgroundSize: "20px 20px",
      }}
    >
      <div className="max-w-md rounded-3xl border border-slate-200/80 bg-white/95 p-8 text-center shadow-sm backdrop-blur-sm">
        <div className="relative mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-600 to-indigo-600 text-white shadow-lg shadow-blue-600/20">
          <MessageCircle size={28} strokeWidth={2} />
          <span className="absolute -right-1 -top-1 h-4 w-4 rounded-full border-2 border-white bg-emerald-500" />
        </div>

        <h2 className="text-xl font-semibold tracking-tight text-slate-900">
          Your inbox is ready
        </h2>

        <p className="mt-2 text-sm leading-relaxed text-slate-500">
          Select a conversation from the sidebar or search for a buyer to
          respond to requests and manage orders in real time.
        </p>

        <div className="mt-6 flex flex-wrap items-center justify-center gap-2">
          {highlights.map(({ icon: Icon, label, tone }) => (
            <div
              key={label}
              className="inline-flex items-center gap-1.5 rounded-full border border-slate-200/80 bg-slate-50/80 px-3 py-1.5 text-xs font-medium text-slate-600"
            >
              <span
                className={`flex h-5 w-5 items-center justify-center rounded-full ${tone}`}
              >
                <Icon size={11} strokeWidth={2.4} />
              </span>
              {label}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
