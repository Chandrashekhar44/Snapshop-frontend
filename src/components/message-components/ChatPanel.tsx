"use client";

import { useRef, useEffect, useState, useCallback } from "react";
import type { KeyboardEvent, ChangeEvent } from "react";
import { useRouter } from "next/navigation";
import {
  Phone,
  Map,
  MoreVertical,
  Send,
  ArrowLeft,
  ArrowDown,
  MapPin,
  Users,
  CheckCheck,
  Clock,
  AlertCircle,
  RotateCcw,
  Sparkles,
} from "lucide-react";

import axios from "@/lib/axios";
import { toast } from "@/components/ui/use-toast";
import { Thread, Message } from "@/types/inbox";
import { cn, getAvatarTone } from "@/lib/message-utils";
import OrderCard from "./OrderCard";
import ProximityBanner from "./ProximityBanner";

interface ChatPanelProps {
  thread: Thread;
  currentUserId?: number | null;
  onSend: (threadId: number, text: string) => void;
  onRetry?: (threadId: number, message: Message) => void;
  onAcceptOrder: (threadId: number) => void;
  onBack?: () => void;
}

const PROXIMITY_THRESHOLD_KM = 0.5;

const QUICK_REPLIES = [
  "Hi! How can I help you?",
  "Yes, it's available right now",
  "I can deliver in 15 mins",
];

export default function ChatPanel({
  
thread,
currentUserId: propUserId,
onSend,
onRetry,
onAcceptOrder,
onBack,
}: ChatPanelProps) {
  const router = useRouter();
  const [input, setInput] = useState("");
  const currentUserId = Number(propUserId);
const hasCurrentUserId =
  propUserId !== null &&
  propUserId !== undefined &&
  Number.isInteger(currentUserId) &&
  currentUserId > 0;
  const [showScrollBtn, setShowScrollBtn] = useState(false);
  const [openingShop, setOpeningShop] = useState(false);

  const otherMember = !thread.isGroup
  ? thread.members?.find((m) =>
      hasCurrentUserId
        ? Number(m.id) !== currentUserId
        : true
    )
  : undefined;

  const canOpenShop = !thread.isGroup && (thread.sellerId != null || Boolean(otherMember?.id));

  const handleOpenShop = useCallback(async () => {
    if (!canOpenShop || openingShop) return;

    const knownSellerId = thread.sellerId ?? otherMember?.sellerId ?? null;
    if (knownSellerId) {
      router.push(`/shop/${knownSellerId}`);
      return;
    }

    if (!otherMember?.id) return;

    setOpeningShop(true);
    try {
      const res = await axios.get(`/api/products/shop/by-user/${otherMember.id}`, {
        withCredentials: true,
      });
      const resolvedId = res.data?.data?.id;
      if (resolvedId) {
        router.push(`/shop/${resolvedId}`);
      } else {
        toast({
          title: "No shop found",
          description: `${thread.name} doesn't have a shop storefront yet.`,
        });
      }
    } catch (err: any) {
      if (err?.response?.status === 404) {
        toast({
          title: "No shop found",
          description: `${thread.name} doesn't have a shop storefront yet.`,
        });
      } else {
        toast({
          title: "Could not open shop",
          description: "Please try again in a moment.",
          variant: "destructive",
        });
      }
    } finally {
      setOpeningShop(false);
    }
  }, [canOpenShop, openingShop, otherMember, router, thread.name, thread.sellerId]);

  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const bottomRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const isNearby = thread.distance <= PROXIMITY_THRESHOLD_KM;
  const lastMsg = thread.messages[thread.messages.length - 1];
  const avatarTone = getAvatarTone(thread.id || thread.name);

  const showBanner = isNearby && lastMsg?.orderRequest != null;

  const scrollToBottom = useCallback((behavior: ScrollBehavior = "smooth") => {
    bottomRef.current?.scrollIntoView({
      behavior,
      block: "end",
    });
  }, []);

  useEffect(() => {
    scrollToBottom("smooth");
  }, [thread.messages, scrollToBottom]);

  const handleScroll = () => {
    const el = scrollContainerRef.current;
    if (!el) return;
    const distanceFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight;
    setShowScrollBtn(distanceFromBottom > 160);
  };

  const handleSend = (overrideText?: string) => {
    const text = (overrideText ?? input).trim();
    if (!text) return;

    onSend(thread.id, text);

    if (!overrideText) {
      setInput("");
      if (textareaRef.current) {
        textareaRef.current.style.height = "auto";
      }
    }
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleInput = (e: ChangeEvent<HTMLTextAreaElement>) => {
    setInput(e.target.value);

    e.target.style.height = "auto";
    e.target.style.height = `${Math.min(e.target.scrollHeight, 120)}px`;
  };


  return (
    <div className="relative flex h-full min-h-0 w-full min-w-0 flex-col overflow-hidden bg-slate-50">
      {/* Frosted Sticky Header */}
      <header className="z-20 flex shrink-0 items-center gap-2.5 border-b border-slate-200/80 bg-white/90 px-3 py-2.5 backdrop-blur-md sm:gap-3 sm:px-5 sm:py-3">
        {onBack && (
          <button
            type="button"
            onClick={onBack}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-slate-600 transition hover:bg-slate-100 active:bg-slate-200 md:hidden"
            aria-label="Back to conversations"
          >
            <ArrowLeft size={19} />
          </button>
        )}

        <div className="relative shrink-0">
          <button
            type="button"
            onClick={handleOpenShop}
            disabled={!canOpenShop || openingShop}
            title={canOpenShop ? `View ${thread.name}'s shop` : thread.name}
            aria-label={canOpenShop ? `View ${thread.name}'s shop` : thread.name}
            className={cn(
              "flex h-10 w-10 items-center justify-center rounded-full text-xs font-semibold ring-1 transition",
              canOpenShop &&
                "cursor-pointer hover:scale-105 hover:ring-2 hover:ring-blue-500 active:scale-95",
              !canOpenShop && "cursor-default",
              openingShop && "opacity-70",
              avatarTone
            )}
          >
            {thread.isGroup ? (
              <Users size={16} strokeWidth={2} />
            ) : (
              thread.initials
            )}
          </button>

          {thread.online && (
            <span className="pointer-events-none absolute bottom-0 right-0 h-2.5 w-2.5 rounded-full border-2 border-white bg-emerald-500" />
          )}
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <h3 className="truncate text-[15px] font-semibold tracking-tight text-slate-900">
              {thread.name}
            </h3>

            <span
              className={cn(
                "hidden shrink-0 items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-medium sm:inline-flex",
                isNearby
                  ? "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200/70"
                  : "bg-slate-100 text-slate-500"
              )}
            >
              <MapPin size={9} strokeWidth={2.2} />
              {thread.distanceLabel} away
            </span>
          </div>

          <p className="mt-0.5 flex items-center gap-1.5 truncate text-xs text-slate-500">
            <span
              className={cn(
                "inline-flex items-center gap-1 font-medium",
                thread.online ? "text-emerald-600" : "text-slate-400"
              )}
            >
              <span
                className={cn(
                  "h-1.5 w-1.5 rounded-full",
                  thread.online ? "bg-emerald-500" : "bg-slate-300"
                )}
              />
              {thread.online ? "Online" : "Offline"}
            </span>
            <span className="text-slate-300 sm:hidden">·</span>
            <span className="truncate text-slate-500 sm:hidden">
              {thread.distanceLabel} away
            </span>
          </p>
        </div>

        <div className="flex shrink-0 items-center gap-1">
          <button
            type="button"
            title="Call buyer"
            aria-label="Call buyer"
            className="flex h-9 w-9 items-center justify-center rounded-xl text-slate-500 transition hover:bg-slate-100 hover:text-slate-900 active:bg-slate-200/80"
          >
            <Phone size={16} />
          </button>

          <button
            type="button"
            title="View on map"
            aria-label="View on map"
            className="flex h-9 w-9 items-center justify-center rounded-xl text-slate-500 transition hover:bg-slate-100 hover:text-slate-900 active:bg-slate-200/80"
          >
            <Map size={16} />
          </button>

          <button
            type="button"
            title="More options"
            aria-label="More options"
            className="flex h-9 w-9 items-center justify-center rounded-xl text-slate-500 transition hover:bg-slate-100 hover:text-slate-900 active:bg-slate-200/80"
          >
            <MoreVertical size={16} />
          </button>
        </div>
      </header>

      {/* Proximity Banner */}
      {showBanner && (
        <div className="z-10 shrink-0 px-3 pt-3 sm:px-5">
          <ProximityBanner
            buyerName={thread.name}
            distance={thread.distanceLabel}
          />
        </div>
      )}

      {/* Messages Canvas */}
      <div
        ref={scrollContainerRef}
        onScroll={handleScroll}
        className="relative flex min-h-0 flex-1 flex-col overflow-y-auto overscroll-contain px-3 py-5 [scrollbar-width:thin] sm:px-6"
        style={{
          backgroundImage:
            "radial-gradient(rgb(203 213 225 / 0.42) 1px, transparent 1px)",
          backgroundSize: "20px 20px",
        }}
      >
        {thread.messages.length === 0 ? (
          <div className="flex flex-1 items-center justify-center">
            <div className="w-full max-w-sm rounded-3xl border border-slate-200/80 bg-white/95 p-6 text-center shadow-sm backdrop-blur-sm sm:p-7">
              <div
                className={cn(
                  "mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl text-base font-semibold ring-1",
                  avatarTone
                )}
              >
                {thread.isGroup ? <Users size={22} /> : thread.initials}
              </div>

              <h3 className="text-base font-semibold tracking-tight text-slate-900">
                Say hello to {thread.name}
              </h3>

              <p className="mt-1.5 text-xs leading-relaxed text-slate-500">
                Your conversation is live. Send a message or pick a quick reply
                below to get started.
              </p>

              <div className="mt-5 flex flex-wrap justify-center gap-2">
                {QUICK_REPLIES.map((reply) => (
                  <button
                    key={reply}
                    type="button"
                    onClick={() => handleSend(reply)}
                    className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:border-blue-300 hover:bg-blue-50 hover:text-blue-700 active:scale-[0.98]"
                  >
                    <Sparkles size={11} className="text-blue-500" />
                    {reply}
                  </button>
                ))}
              </div>
            </div>
          </div>
        ) : (
          <div className="mx-auto flex w-full max-w-3xl flex-col">
            {thread.messages.map((msg, index) => {
              const prevMsg = thread.messages[index - 1];
              const nextMsg = thread.messages[index + 1];

              const isSender =
  hasCurrentUserId &&
  Number(msg.senderId) === currentUserId;

              const isSameAsPrev =
                prevMsg && Number(prevMsg.senderId) === Number(msg.senderId);
              const isSameAsNext =
                nextMsg && Number(nextMsg.senderId) === Number(msg.senderId);

              const showAvatar = !isSender && !isSameAsNext;
              const showTimestamp =
                !isSameAsNext ||
                Boolean(msg.orderRequest) ||
                msg.status === "sending" ||
                msg.status === "failed";

              return (
                <MessageBubble
                  key={msg.clientTempId || msg.id}
                  message={msg}
                  initials={thread.initials}
                  avatarTone={avatarTone}
                  isSender={isSender}
                  isFirstInGroup={!isSameAsPrev}
                  isLastInGroup={!isSameAsNext}
                  showAvatar={showAvatar}
                  showTimestamp={showTimestamp}
                  onAcceptOrder={() => onAcceptOrder(thread.id)}
                  onRetry={onRetry ? () => onRetry(thread.id, msg) : undefined}
                  onAvatarClick={canOpenShop ? handleOpenShop : undefined}
                  avatarTitle={canOpenShop ? `View ${thread.name}'s shop` : undefined}
                />
              );
            })}
          </div>
        )}

        <div ref={bottomRef} className="h-1 shrink-0" />
      </div>

      {/* Scroll-to-bottom FAB */}
      {showScrollBtn && (
        <button
          type="button"
          onClick={() => scrollToBottom("smooth")}
          aria-label="Scroll to latest message"
          className="animate-fade-in absolute bottom-24 right-5 z-20 flex h-9 w-9 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-600 shadow-md transition hover:bg-slate-50 hover:text-slate-900 active:scale-95"
        >
          <ArrowDown size={16} />
        </button>
      )}

      {/* Composer Dock */}
      <div className="relative z-30 w-full shrink-0 border-t border-slate-200/80 bg-white/95 px-3 py-3 pb-[env(safe-area-inset-bottom,12px)] backdrop-blur-md sm:px-5">
        <div className="mx-auto flex w-full max-w-3xl items-end gap-2">
          <div className="relative z-30 flex min-w-0 flex-1 items-end rounded-2xl border border-slate-200/90 bg-slate-50/80 px-1 py-1 shadow-xs transition focus-within:border-blue-500 focus-within:bg-white focus-within:ring-4 focus-within:ring-blue-500/10">
            <textarea
              ref={textareaRef}
              value={input}
              onChange={handleInput}
              onKeyDown={handleKeyDown}
              placeholder={`Message ${thread.name}...`}
              rows={1}
              enterKeyHint="send"
              className="relative z-30 block min-h-[40px] min-w-0 flex-1 resize-none touch-auto bg-transparent px-3 py-2 text-[15px] leading-snug text-slate-900 outline-none placeholder:text-slate-400 sm:text-sm"
              style={{
                maxHeight: "120px",
                pointerEvents: "auto",
                WebkitUserSelect: "text",
                userSelect: "text",
              }}
            />
          </div>

          <button
            type="button"
            onClick={() => handleSend()}
            disabled={!input.trim()}
            className="relative z-30 flex h-12 w-12 shrink-0 touch-manipulation items-center justify-center rounded-2xl bg-gradient-to-br from-blue-600 to-indigo-600 text-white shadow-sm shadow-blue-600/25 transition hover:from-blue-700 hover:to-indigo-700 active:scale-[0.96] disabled:cursor-not-allowed disabled:opacity-35 disabled:shadow-none"
            aria-label="Send message"
          >
            <Send size={17} strokeWidth={2.2} className="-ml-0.5" />
          </button>
        </div>

        <p className="mx-auto mt-1.5 hidden max-w-3xl px-1 text-[10px] text-slate-400 sm:block">
          Press <kbd className="rounded border border-slate-200 bg-slate-100 px-1 py-0.5 font-sans text-[9px] font-medium text-slate-500">Enter</kbd> to send · <kbd className="rounded border border-slate-200 bg-slate-100 px-1 py-0.5 font-sans text-[9px] font-medium text-slate-500">Shift + Enter</kbd> for a new line
        </p>
      </div>
    </div>
  );
}

function MessageBubble({
  message,
  initials,
  avatarTone,
  isSender,
  isFirstInGroup,
  isLastInGroup,
  showAvatar,
  showTimestamp,
  onAcceptOrder,
  onRetry,
  onAvatarClick,
  avatarTitle,
}: {
  message: Message;
  initials: string;
  avatarTone: string;
  isSender: boolean;
  isFirstInGroup: boolean;
  isLastInGroup: boolean;
  showAvatar: boolean;
  showTimestamp: boolean;
  onAcceptOrder: () => void;
  onRetry?: () => void;
  onAvatarClick?: () => void;
  avatarTitle?: string;
}) {
  const isSending = message.status === "sending";
  const isFailed = message.status === "failed";

  return (
    <div
      className={cn(
        "flex min-w-0 items-end gap-2",
        isFirstInGroup ? "mt-3.5 first:mt-0" : "mt-1",
        isSender ? "justify-end" : "justify-start"
      )}
    >
      {/* Recipient avatar slot (aligned on left for incoming messages) */}
      {!isSender && (
        <div className="w-7 shrink-0">
          {showAvatar && (
            onAvatarClick ? (
              <button
                type="button"
                onClick={onAvatarClick}
                title={avatarTitle}
                aria-label={avatarTitle}
                className={cn(
                  "flex h-7 w-7 cursor-pointer items-center justify-center rounded-full text-[10px] font-semibold ring-1 transition hover:scale-110 hover:ring-2 hover:ring-blue-500 active:scale-95",
                  avatarTone
                )}
              >
                {initials}
              </button>
            ) : (
              <div
                className={cn(
                  "flex h-7 w-7 items-center justify-center rounded-full text-[10px] font-semibold ring-1",
                  avatarTone
                )}
              >
                {initials}
              </div>
            )
          )}
        </div>
      )}

      <div
        className={cn(
          "flex min-w-0 max-w-[82%] flex-col sm:max-w-[68%]",
          isSender ? "items-end" : "items-start"
        )}
      >
        <div
          className={cn(
            "break-words [overflow-wrap:anywhere] px-3.5 py-2.5 text-[14px] leading-relaxed transition sm:px-4",
            isSender
              ? cn(
                  "rounded-2xl bg-gradient-to-br from-blue-600 to-blue-700 text-white shadow-sm shadow-blue-600/15",
                  !isFirstInGroup && "rounded-tr-md",
                  isLastInGroup ? "rounded-br-sm" : "rounded-br-md",
                  isSending && "opacity-85",
                  isFailed && "from-rose-600 to-rose-700 shadow-rose-600/15"
                )
              : cn(
                  "rounded-2xl border border-slate-200/75 bg-white text-slate-800 shadow-xs",
                  !isFirstInGroup && "rounded-tl-md",
                  isLastInGroup ? "rounded-bl-sm" : "rounded-bl-md"
                )
          )}
        >
          {message.text}
        </div>

        {message.orderRequest && (
          <OrderCard
            order={message.orderRequest}
            onAccept={onAcceptOrder}
          />
        )}

        {showTimestamp && (
          <div
            className={cn(
              "mt-1 flex items-center gap-1.5 px-1 text-[10px] tabular-nums",
              isFailed ? "text-rose-600" : "text-slate-400",
              isSender ? "justify-end" : "justify-start"
            )}
          >
            {isFailed ? (
              <>
                <AlertCircle size={11} />
                <span>Failed to send</span>
                {onRetry && (
                  <button
                    type="button"
                    onClick={onRetry}
                    className="ml-0.5 inline-flex items-center gap-0.5 font-semibold text-rose-700 underline hover:text-rose-800"
                  >
                    <RotateCcw size={10} />
                    Retry
                  </button>
                )}
              </>
            ) : (
              <>
                <span>{message.time}</span>
                {isSender &&
                  (isSending ? (
                    <Clock size={11} className="text-slate-400" aria-label="Sending" />
                  ) : (
                    <CheckCheck size={12} className="text-blue-500/80" aria-label="Sent" />
                  ))}
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
