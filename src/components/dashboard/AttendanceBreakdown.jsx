import React from 'react';
import { motion } from 'framer-motion';
import { PieChart } from 'lucide-react';

const GPU_STYLE = {
  transform: 'translate3d(0, 0, 0)',
  backfaceVisibility: 'hidden',
  willChange: 'transform, opacity',
};

export default function AttendanceBreakdown({ summary }) {
  const accepted = Number(summary?.accepted) || 0;
  const declined = Number(summary?.declined) || 0;
  const totalDecided = accepted + declined;

  const acceptedPct = totalDecided > 0 ? Math.round((accepted / totalDecided) * 100) : 0;
  const declinedPct = totalDecided > 0 ? 100 - acceptedPct : 0;

  // SVG Donut geometry
  const radius = 42;
  const circumference = 2 * Math.PI * radius;
  const acceptedArc = totalDecided > 0 ? (accepted / totalDecided) * circumference : 0;

  return (
    <motion.section
      aria-label="Attendance Breakdown"
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay: 0.12, ease: [0.22, 1, 0.36, 1] }}
      style={GPU_STYLE}
      className="rounded-2xl backdrop-blur-xl bg-white/65 border border-white/80 shadow-glass p-5 sm:p-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 mb-5">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-[#FAF0F0] border border-[#EBD4D4] flex items-center justify-center">
            <PieChart className="w-4 h-4 text-[#B88282]" />
          </div>
          <div>
            <h2 className="text-sm font-semibold text-[#2C2724] tracking-wide">
              Attendance Breakdown
            </h2>
            <p className="text-xs text-[#8C7D73]">
              Acceptance vs. decline ratio across {totalDecided} decided responses
            </p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-[auto_1fr] gap-6 items-center">
        {/* Donut Chart */}
        <div className="relative w-28 h-28 mx-auto md:mx-0 flex items-center justify-center shrink-0">
          <svg
            viewBox="0 0 110 110"
            className="w-full h-full -rotate-90"
            role="img"
            aria-label={`Accepted ${acceptedPct} percent, Declined ${declinedPct} percent`}
          >
            <circle
              cx="55"
              cy="55"
              r={radius}
              fill="none"
              stroke="rgba(225, 29, 72, 0.16)"
              strokeWidth="12"
            />
            {totalDecided > 0 && (
              <circle
                cx="55"
                cy="55"
                r={radius}
                fill="none"
                stroke="#10B981"
                strokeWidth="12"
                strokeLinecap="round"
                strokeDasharray={`${acceptedArc} ${circumference}`}
                style={{ transition: 'stroke-dasharray 0.5s ease-out' }}
              />
            )}
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
            <span className="font-sans text-2xl font-semibold tracking-tight text-[#2C2724] tabular-nums leading-none">
              {acceptedPct}%
            </span>
            <span className="text-[10px] uppercase tracking-wider text-[#7A6E65] mt-0.5">
              Accepted
            </span>
          </div>
        </div>

        {/* Segmented Progress Bar + Legend */}
        <div className="space-y-4">
          <div className="h-3.5 w-full rounded-full bg-white/80 border border-[#EAE2D8] overflow-hidden flex">
            {totalDecided > 0 ? (
              <>
                <div
                  className="h-full bg-emerald-500/85"
                  style={{
                    width: `${acceptedPct}%`,
                    transition: 'width 0.45s ease-out',
                  }}
                  title={`Joyfully Accepts: ${acceptedPct}%`}
                />
                <div
                  className="h-full bg-rose-400/85"
                  style={{
                    width: `${declinedPct}%`,
                    transition: 'width 0.45s ease-out',
                  }}
                  title={`Regretfully Declines: ${declinedPct}%`}
                />
              </>
            ) : (
              <div className="h-full w-full bg-[#EAE2D8]/60" />
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="rounded-xl bg-white/60 border border-white/80 px-3.5 py-2.5 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 shrink-0" />
                <span className="text-xs font-medium text-[#3A322D]">Joyfully Accepts</span>
              </div>
              <div className="text-xs font-semibold text-[#2C2724] tabular-nums">
                {accepted} <span className="text-[#8C7D73] font-normal">({acceptedPct}%)</span>
              </div>
            </div>

            <div className="rounded-xl bg-white/60 border border-white/80 px-3.5 py-2.5 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-rose-400 shrink-0" />
                <span className="text-xs font-medium text-[#3A322D]">Regretfully Declines</span>
              </div>
              <div className="text-xs font-semibold text-[#2C2724] tabular-nums">
                {declined} <span className="text-[#8C7D73] font-normal">({declinedPct}%)</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </motion.section>
  );
}
