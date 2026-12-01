import React from 'react';
import { motion } from 'framer-motion';
import { Users, CalendarClock, UserPlus } from 'lucide-react';

const GPU_STYLE = {
  transform: 'translate3d(0, 0, 0)',
  backfaceVisibility: 'hidden',
  willChange: 'transform, opacity',
};

function formatTimestamp(ts) {
  if (!ts) return '—';
  const parsed = new Date(ts);
  if (Number.isNaN(parsed.getTime())) {
    return ts;
  }
  return parsed.toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

function StatusBadge({ status }) {
  const lower = String(status || '').toLowerCase();
  const isAccepted = lower.includes('accept');
  const isDeclined = lower.includes('decline');

  if (isAccepted) {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-800 border border-emerald-200/80 whitespace-nowrap">
        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 shrink-0" />
        {status}
      </span>
    );
  }

  if (isDeclined) {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-rose-50 text-rose-800 border border-rose-200/80 whitespace-nowrap">
        <span className="w-1.5 h-1.5 rounded-full bg-rose-500 shrink-0" />
        {status}
      </span>
    );
  }

  return (
    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-amber-50 text-amber-800 border border-amber-200/80 whitespace-nowrap">
      <span className="w-1.5 h-1.5 rounded-full bg-amber-500 shrink-0" />
      {status || 'Pending'}
    </span>
  );
}

export default function GuestTable({ rows, totalRows, isLoading, onClearFilters }) {
  if (isLoading && rows.length === 0) {
    return (
      <div className="rounded-2xl backdrop-blur-xl bg-white/65 border border-white/80 shadow-glass p-6 space-y-3">
        {[1, 2, 3, 4].map((item) => (
          <div
            key={item}
            className="h-12 rounded-xl bg-white/60 border border-white/70 animate-pulse"
          />
        ))}
      </div>
    );
  }

  if (rows.length === 0) {
    const hasActiveFilter = totalRows > 0;
    return (
      <div className="rounded-2xl backdrop-blur-xl bg-white/65 border border-white/80 shadow-glass p-10 text-center">
        <div className="w-12 h-12 rounded-2xl bg-[#FAF0F0] border border-[#EBD4D4] mx-auto flex items-center justify-center mb-3">
          <Users className="w-5 h-5 text-[#B88282]" />
        </div>
        <h3 className="font-cormorant text-2xl font-semibold text-[#2C2724]">
          {hasActiveFilter ? 'No matching guests found' : 'No RSVP responses yet'}
        </h3>
        <p className="text-xs sm:text-sm text-[#7A6E65] mt-1 max-w-md mx-auto">
          {hasActiveFilter
            ? 'Try switching the attendance filter to view other responses.'
            : 'Once guests submit their RSVP, their names, party sizes, and plus-ones will appear here.'}
        </p>
        {hasActiveFilter && onClearFilters && (
          <button
            type="button"
            onClick={onClearFilters}
            className="mt-4 px-4 py-2 rounded-full bg-white/80 hover:bg-white border border-[#EAE2D8] text-xs font-semibold text-[#2C2724] transition-colors cursor-pointer"
          >
            Reset Filter
          </button>
        )}
      </div>
    );
  }

  return (
    <motion.section
      aria-label="Guest Data Table"
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay: 0.18, ease: [0.22, 1, 0.36, 1] }}
      style={GPU_STYLE}
      className="rounded-2xl backdrop-blur-xl bg-white/65 border border-white/80 shadow-glass overflow-hidden"
    >
      <div className="px-5 py-4 border-b border-white/70 flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-sm font-semibold text-[#2C2724] tracking-wide">
          Guest Roster
        </h2>
        <span className="text-xs text-[#7A6E65] font-medium">
          Showing <span className="font-semibold text-[#2C2724] tabular-nums">{rows.length}</span>{' '}
          of <span className="font-semibold text-[#2C2724] tabular-nums">{totalRows}</span>{' '}
          responses (newest first)
        </span>
      </div>

      {/* Desktop & Tablet Horizontally Scrollable Table */}
      <div className="hidden md:block overflow-x-auto">
        <table className="w-full text-left border-collapse min-w-[680px]">
          <thead>
            <tr className="border-b border-[#EAE2D8]/70 bg-white/40 text-[11px] font-semibold uppercase tracking-[0.1em] text-[#7A6E65]">
              <th className="py-3.5 px-5 whitespace-nowrap">Timestamp</th>
              <th className="py-3.5 px-5 whitespace-nowrap">Name</th>
              <th className="py-3.5 px-5 whitespace-nowrap">Status</th>
              <th className="py-3.5 px-5 text-center whitespace-nowrap">Guests Count</th>
              <th className="py-3.5 px-5 whitespace-nowrap">Additional Name(s)</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#EAE2D8]/50 text-sm text-[#2C2724]">
            {rows.map((row) => (
              <tr
                key={row.id}
                className="hover:bg-white/55 transition-colors"
              >
                <td className="py-3.5 px-5 text-xs text-[#7A6E65] whitespace-nowrap tabular-nums">
                  {formatTimestamp(row.timestamp)}
                </td>
                <td className="py-3.5 px-5 font-semibold text-[#2C2724]">
                  {row.name}
                </td>
                <td className="py-3.5 px-5">
                  <StatusBadge status={row.status} />
                </td>
                <td className="py-3.5 px-5 text-center font-semibold tabular-nums">
                  {row.guestCount}
                </td>
                <td className="py-3.5 px-5 text-xs sm:text-sm text-[#5A4F48]">
                  {row.additionalNames ? (
                    row.additionalNames
                  ) : (
                    <span className="text-[#A6998E] italic">—</span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Mobile Stacked Cards */}
      <div className="md:hidden divide-y divide-[#EAE2D8]/60">
        {rows.map((row) => (
          <div key={row.id} className="p-4 space-y-2.5 bg-white/30">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h3 className="text-sm font-semibold text-[#2C2724]">{row.name}</h3>
                <div className="flex items-center gap-1.5 text-[11px] text-[#7A6E65] mt-0.5">
                  <CalendarClock className="w-3 h-3 shrink-0" />
                  <span>{formatTimestamp(row.timestamp)}</span>
                </div>
              </div>
              <StatusBadge status={row.status} />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs text-[#5A4F48]">
              <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white/70 border border-white/80">
                <Users className="w-3.5 h-3.5 text-[#B88282]" />
                <span>
                  Guests: <strong className="text-[#2C2724] tabular-nums">{row.guestCount}</strong>
                </span>
              </div>

              {row.additionalNames && (
                <div className="inline-flex items-center gap-1.5 text-xs text-[#5A4F48]">
                  <UserPlus className="w-3.5 h-3.5 text-[#9E8260] shrink-0" />
                  <span>{row.additionalNames}</span>
                </div>
              )}
            </div>
          </div>
        ))}
      </div>
    </motion.section>
  );
}
