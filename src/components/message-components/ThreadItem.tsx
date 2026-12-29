import { MapPin, Users } from "lucide-react";
import { Thread } from "@/types/inbox";
import { cn, getAvatarTone } from "@/lib/message-utils";

interface ThreadItemProps {
  thread: Thread;
  isActive: boolean;
  onClick: () => void;
}

const PROXIMITY_THRESHOLD_KM = 0.5;

export default function ThreadItem({
  thread,
  isActive,
  onClick,
}: ThreadItemProps) {
  const hasUnread = thread.unread > 0;
  const isNearby = thread.distance <= PROXIMITY_THRESHOLD_KM;
  const avatarTone = getAvatarTone(thread.id || thread.name);

  return (
    <button
      onClick={onClick}
      className={cn(
        "group relative flex w-full items-start gap-3 rounded-xl px-3 py-3 text-left transition-all",
        isActive
          ? "bg-blue-50/90 ring-1 ring-blue-200/70"
          : hasUnread
          ? "bg-slate-50/90 hover:bg-blue-50/50"
          : "hover:bg-slate-50"
      )}
    >
      {/* Active indicator bar */}
      {isActive && (
        <span className="absolute left-0 top-3 bottom-3 w-[3px] rounded-r-full bg-blue-600" />
      )}

      {/* Avatar */}
      <div className="relative shrink-0">
        <div
          className={cn(
            "flex h-11 w-11 items-center justify-center rounded-full text-xs font-semibold ring-1 transition-transform group-hover:scale-[1.02]",
            avatarTone,
            isActive && "ring-2 ring-blue-500/30"
          )}
        >
          {thread.isGroup ? (
            <Users size={17} strokeWidth={2} />
          ) : (
            thread.initials
          )}
        </div>

        {thread.online && (
          <span
            className="absolute bottom-0 right-0 h-3 w-3 rounded-full border-2 border-white bg-emerald-500"
            aria-label="Online"
          />
        )}
      </div>

      {/* Content */}
      <div className="min-w-0 flex-1">
        <div className="flex items-baseline justify-between gap-2">
          <span
            className={cn(
              "truncate text-sm tracking-tight",
              hasUnread || isActive
                ? "font-semibold text-slate-900"
                : "font-medium text-slate-800"
            )}
          >
            {thread.name}
          </span>

          <span
            className={cn(
              "shrink-0 text-[11px] tabular-nums",
              hasUnread
                ? "font-semibold text-blue-600"
                : "text-slate-400"
            )}
          >
            {thread.time}
          </span>
        </div>

        <p
          className={cn(
            "mt-0.5 truncate text-[13px] leading-snug",
            hasUnread
              ? "font-medium text-slate-700"
              : thread.preview
              ? "text-slate-500"
              : "italic text-slate-400"
          )}
        >
          {thread.preview || "No messages yet"}
        </p>

        <div className="mt-1.5 flex items-center justify-between gap-2">
          <span
            className={cn(
              "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-medium",
              isNearby
                ? "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200/70"
                : "bg-slate-100 text-slate-500"
            )}
          >
            <MapPin size={9} strokeWidth={2.2} />
            {thread.distanceLabel}
          </span>

          {hasUnread && (
            <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-blue-600 px-1.5 text-[10px] font-semibold tabular-nums text-white shadow-xs shadow-blue-600/25">
              {thread.unread > 99 ? "99+" : thread.unread}
            </span>
          )}
        </div>
      </div>
    </button>
  );
}
