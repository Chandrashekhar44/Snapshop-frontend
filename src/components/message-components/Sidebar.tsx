"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Search,
  ShoppingBag,
  X,
  ArrowUpRight,
  MessageSquareDashed,
  UserSearch,
} from "lucide-react";

import ThreadItem from "./ThreadItem";
import axios from "@/lib/axios";
import { cn, getAvatarTone, getInitials } from "@/lib/message-utils";
import { Thread } from "@/types/inbox";
import Image from "next/image";

type FilterType = "all" | "nearby" | "new";

interface SidebarProps {
  threads: Thread[];
  activeId: number | null;
  onSelect: (id: number) => void;
  onAddThread: (thread: Thread) => void;
  threadsLoading?: boolean;
}

interface SearchUser {
  id: number;
  username: string;
  email: string;
  role?: string;
}

const PROXIMITY_THRESHOLD_KM = 0.5;

export default function Sidebar({
  threads,
  activeId,
  onSelect,
  onAddThread,
  threadsLoading = false,
}: SidebarProps) {
  const [filter, setFilter] = useState<FilterType>("all");
  const [search, setSearch] = useState("");
  const [searchResults, setSearchResults] = useState<SearchUser[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!search.trim()) {
      setSearchResults([]);
      setError("");
      return;
    }

    const controller = new AbortController();

    const fetchUsers = async () => {
      try {
        setLoading(true);
        setError("");

        const res = await axios.get("/api/messages/search", {
          params: { search },
          signal: controller.signal,
        });

        setSearchResults(res.data?.data?.users || []);
      } catch (err: any) {
        if (
          err?.name !== "AbortError" &&
          err?.name !== "CanceledError" &&
          err?.code !== "ERR_CANCELED"
        ) {
          setError(err.message || "Something went wrong");
        }
      } finally {
        setLoading(false);
      }
    };

    const timer = setTimeout(fetchUsers, 400);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [search]);

  const handleUserSelect = async (user: SearchUser) => {
    try {
      const existingThread = threads.find(
        (t) =>
          !t.isGroup &&
          t.members?.some((m) => Number(m.id) === Number(user.id))
      );

      if (existingThread) {
        onSelect(existingThread.id);
        setSearch("");
        setSearchResults([]);
        return;
      }

      const sellerId = localStorage.getItem("userId");

      const findRes = await axios.get("/api/messages/conversations/find", {
        params: { buyerId: user.id, sellerId },
      });

      const conversation = findRes.data;

      const msgRes = await axios.get(
        `/api/messages/conversation/${conversation.id}/messages`
      );

      const rawMessages = Array.isArray(msgRes.data) ? msgRes.data : [];
      const formattedMessages = rawMessages.map((m: any) => ({
        id: String(m.id),
        senderId: m.senderId,
        text: m.text,
        time: new Date(m.createdAt).toLocaleTimeString([], {
          hour: "2-digit",
          minute: "2-digit",
        }),
      }));

      const newThread: Thread = {
        ...conversation,
        id: conversation.id,
        isGroup: Boolean(conversation.isGroup),
        members: [{ id: user.id, username: user.username }],
        name: user.username,
        initials: getInitials(user.username),
        online: false,
        unread: 0,
        distance: 0,
        distanceLabel: "Nearby",
        preview:
          formattedMessages.length > 0
            ? formattedMessages[formattedMessages.length - 1].text
            : "",
        time: new Date(
          conversation.updatedAt || Date.now()
        ).toLocaleTimeString([], {
          hour: "2-digit",
          minute: "2-digit",
        }),
        messages: formattedMessages,
      };

      onAddThread(newThread);
      onSelect(newThread.id);

      setSearch("");
      setSearchResults([]);
    } catch (err: any) {
      console.error("handleUserSelect error:", err.message);
    }
  };

  const counts = useMemo(() => {
    const nearby = threads.filter(
      (t) => t.distance <= PROXIMITY_THRESHOLD_KM
    ).length;
    const unread = threads.filter((t) => t.unread > 0).length;
    return { all: threads.length, nearby, new: unread };
  }, [threads]);

  const filteredThreads = useMemo(() => {
    const q = search.toLowerCase();
    return threads.filter((thread) => {
      const matchesSearch =
        (thread.name ?? "").toLowerCase().includes(q) ||
        (thread.preview ?? "").toLowerCase().includes(q);

      if (!matchesSearch) return false;

      if (filter === "nearby") {
        return thread.distance <= PROXIMITY_THRESHOLD_KM;
      }

      if (filter === "new") {
        return thread.unread > 0;
      }

      return true;
    });
  }, [threads, search, filter]);

  const tabs: { key: FilterType; label: string; count: number }[] = [
    { key: "all", label: "All", count: counts.all },
    { key: "nearby", label: "Nearby", count: counts.nearby },
    { key: "new", label: "Unread", count: counts.new },
  ];

  return (
    <aside className="flex h-full w-full min-w-0 flex-col overflow-hidden border-r border-slate-200/80 bg-white">
      {/* Header */}
      <div className="shrink-0 px-4 pb-3 pt-4 sm:px-5 sm:pt-5">
        <div className="flex items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-blue-600 to-indigo-600 text-white shadow-sm shadow-blue-600/20">
              <div className="flex items-center">
                              <Image
                                src="/logo.png"
                                alt="SnapShop"
                                width={160}
                                height={55}
                                priority
                                className="h-10 w-auto object-contain"
                              />
                            </div>
            </div>

            <div className="min-w-0">
              <h1 className="truncate text-[17px] font-semibold leading-tight tracking-tight text-slate-900">
                Messages
              </h1>
              <p className="truncate text-xs text-slate-500">
                Snap Shop Seller Inbox
              </p>
            </div>
          </div>

          <div
            className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-emerald-200/80 bg-emerald-50 px-2.5 py-1 text-[11px] font-medium text-emerald-700"
            title="Live buyer radius active"
          >
            <span className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" />
            </span>
            0.5 km
          </div>
        </div>
      </div>

      {/* Search */}
      <div className="shrink-0 px-4 pb-3 sm:px-5">
        <div className="group relative">
          <Search
            size={15}
            className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 transition-colors group-focus-within:text-blue-600"
          />

          <input
            type="text"
            placeholder="Search people or messages..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="h-10 w-full rounded-xl border border-slate-200/90 bg-slate-50/80 pl-10 pr-9 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 hover:bg-slate-100/70 focus:border-blue-500 focus:bg-white focus:ring-4 focus:ring-blue-500/10"
          />

          {search && (
            <button
              type="button"
              onClick={() => {
                setSearch("");
                setSearchResults([]);
              }}
              aria-label="Clear search"
              className="absolute right-2.5 top-1/2 flex h-5 w-5 -translate-y-1/2 items-center justify-center rounded-full text-slate-400 transition hover:bg-slate-200/70 hover:text-slate-600"
            >
              <X size={13} />
            </button>
          )}
        </div>
      </div>

      {/* Segmented Filter Tabs */}
      {!search.trim() && (
        <div className="shrink-0 border-b border-slate-100 px-4 pb-3 sm:px-5">
          <div
            className="grid grid-cols-3 gap-1 rounded-xl bg-slate-100/90 p-1"
            role="tablist"
            aria-label="Conversation filters"
          >
            {tabs.map((tab) => {
              const isSelected = filter === tab.key;
              return (
                <button
                  key={tab.key}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() => setFilter(tab.key)}
                  className={cn(
                    "flex items-center justify-center gap-1.5 rounded-lg px-2 py-1.5 text-xs font-medium transition-all",
                    isSelected
                      ? "bg-white text-slate-900 shadow-xs ring-1 ring-slate-200/60"
                      : "text-slate-500 hover:text-slate-800"
                  )}
                >
                  <span>{tab.label}</span>
                  {tab.count > 0 && (
                    <span
                      className={cn(
                        "inline-flex h-4 min-w-4 items-center justify-center rounded-full px-1 text-[10px] font-semibold tabular-nums",
                        tab.key === "new" && !isSelected
                          ? "bg-blue-600 text-white"
                          : isSelected
                          ? "bg-slate-100 text-slate-700"
                          : "bg-slate-200/80 text-slate-600"
                      )}
                    >
                      {tab.count}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* List */}
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-2 py-2 [scrollbar-width:thin]">
        {search.trim() ? (
          loading ? (
            <div className="space-y-1 px-1 py-1">
              {Array.from({ length: 4 }).map((_, i) => (
                <div
                  key={i}
                  className="flex animate-pulse items-center gap-3 rounded-xl px-3 py-2.5"
                >
                  <div className="h-10 w-10 shrink-0 rounded-full bg-slate-100" />
                  <div className="min-w-0 flex-1 space-y-2">
                    <div className="h-3.5 w-2/5 rounded-full bg-slate-100" />
                    <div className="h-3 w-3/5 rounded-full bg-slate-100" />
                  </div>
                </div>
              ))}
            </div>
          ) : error ? (
            <div className="mx-2 my-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-center text-xs font-medium text-rose-600">
              {error}
            </div>
          ) : searchResults.length === 0 ? (
            <div className="flex flex-col items-center justify-center px-6 py-14 text-center">
              <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
                <UserSearch size={22} />
              </div>
              <p className="text-sm font-medium text-slate-700">
                No users found
              </p>
              <p className="mt-1 text-xs text-slate-400">
                Try searching with a different name or email.
              </p>
            </div>
          ) : (
            <div className="space-y-0.5">
              <p className="px-3 pb-1.5 pt-1 text-[11px] font-medium uppercase tracking-wider text-slate-400">
                People
              </p>
              {searchResults.map((user) => (
                <button
                  key={user.id}
                  onClick={() => handleUserSelect(user)}
                  className="group flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition hover:bg-slate-50 active:bg-slate-100"
                >
                  <div
                    className={cn(
                      "flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-xs font-semibold ring-1",
                      getAvatarTone(user.id || user.username)
                    )}
                  >
                    {getInitials(user.username)}
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      <p className="truncate text-sm font-medium text-slate-900">
                        {user.username}
                      </p>
                      {user.role && (
                        <span className="shrink-0 rounded-md bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium capitalize text-slate-500">
                          {user.role.toLowerCase()}
                        </span>
                      )}
                    </div>
                    <p className="mt-0.5 truncate text-xs text-slate-500">
                      {user.email}
                    </p>
                  </div>

                  <ArrowUpRight
                    size={15}
                    className="shrink-0 text-slate-300 transition group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-blue-600"
                  />
                </button>
              ))}
            </div>
          )
        ) : threadsLoading ? (
          <div className="space-y-1.5 py-1">
            {Array.from({ length: 6 }).map((_, i) => (
              <div
                key={i}
                className="flex animate-pulse items-start gap-3 rounded-xl px-3 py-3"
              >
                <div className="h-11 w-11 shrink-0 rounded-full bg-slate-100" />
                <div className="min-w-0 flex-1 space-y-2 pt-0.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="h-3.5 w-28 rounded-full bg-slate-100" />
                    <div className="h-2.5 w-10 rounded-full bg-slate-100" />
                  </div>
                  <div className="h-3 w-4/5 rounded-full bg-slate-100" />
                  <div className="h-4 w-16 rounded-full bg-slate-100" />
                </div>
              </div>
            ))}
          </div>
        ) : filteredThreads.length === 0 ? (
          <div className="flex flex-col items-center justify-center px-6 py-16 text-center">
            <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
              <MessageSquareDashed size={22} />
            </div>
            <p className="text-sm font-medium text-slate-700">
              {filter === "new"
                ? "You're all caught up"
                : filter === "nearby"
                ? "No nearby chats yet"
                : "No conversations yet"}
            </p>
            <p className="mt-1 text-xs text-slate-400">
              {filter === "all"
                ? "Search for a buyer above to start chatting."
                : "Switch to All to view every conversation."}
            </p>
          </div>
        ) : (
          <div className="space-y-0.5">
            {filteredThreads.map((thread) => (
              <ThreadItem
                key={thread.id}
                thread={thread}
                isActive={activeId === thread.id}
                onClick={() => onSelect(thread.id)}
              />
            ))}
          </div>
        )}
      </div>
    </aside>
  );
}
