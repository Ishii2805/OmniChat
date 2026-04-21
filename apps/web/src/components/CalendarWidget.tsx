"use client";

import { Calendar, Clock, Video, ExternalLink } from "lucide-react";
import { motion } from "framer-motion";
import { format, isToday, isTomorrow, formatDistanceToNowStrict } from "date-fns";
import { useUIStore } from "@/lib/store";
import type { CalendarEvent } from "@omnichat/types";

export function CalendarWidget() {
  const { upcomingEvents } = useUIStore();

  if (upcomingEvents.length === 0) {
    return (
      <div className="glass-card p-4 mx-2 mb-3">
        <div className="flex items-center gap-2 mb-3">
          <Calendar size={13} className="text-violet-400" />
          <span className="text-xs font-semibold text-slate-400">Upcoming</span>
        </div>
        <p className="text-xs text-slate-600 text-center py-2">
          Connect Google Calendar to see events
        </p>
      </div>
    );
  }

  return (
    <div className="glass-card p-4 mx-2 mb-3">
      <div className="flex items-center gap-2 mb-3">
        <Calendar size={13} className="text-violet-400" />
        <span className="text-xs font-semibold text-slate-400">Upcoming</span>
        <span className="text-[10px] text-slate-700 ml-auto">
          {upcomingEvents.length} event{upcomingEvents.length !== 1 ? "s" : ""}
        </span>
      </div>

      <div className="space-y-2">
        {upcomingEvents.slice(0, 3).map((event) => (
          <EventRow key={event.id} event={event} />
        ))}
      </div>
    </div>
  );
}

function EventRow({ event }: { event: CalendarEvent }) {
  const start = new Date(event.start);
  const dayLabel = isToday(start) ? "Today" : isTomorrow(start) ? "Tomorrow" : format(start, "EEE");
  const timeLabel = format(start, "h:mm a");
  const countdown = formatDistanceToNowStrict(start, { addSuffix: true });

  return (
    <motion.div
      initial={{ opacity: 0, x: -4 }}
      animate={{ opacity: 1, x: 0 }}
      className="flex items-start gap-2.5 group"
    >
      {/* Time column */}
      <div className="flex-shrink-0 text-right w-14">
        <p className="text-[10px] font-semibold text-violet-400">{dayLabel}</p>
        <p className="text-[10px] text-slate-600">{timeLabel}</p>
      </div>

      {/* Event info */}
      <div className="flex-1 min-w-0 py-0.5">
        <div className="flex items-center gap-1.5">
          <p className="text-xs font-medium text-slate-300 truncate">{event.title}</p>
          {event.meetingUrl && (
            <a
              href={event.meetingUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex-shrink-0 text-cyan-500 hover:text-cyan-300 transition-colors"
              title="Join meeting"
            >
              <Video size={11} />
            </a>
          )}
        </div>
        <p className="text-[10px] text-slate-600">{countdown}</p>
      </div>
    </motion.div>
  );
}
