import React from 'react';
import { motion } from 'framer-motion';
import { ClipboardList, Users, HeartHandshake, MailX } from 'lucide-react';

const GPU_STYLE = {
  transform: 'translate3d(0, 0, 0)',
  backfaceVisibility: 'hidden',
  willChange: 'transform, opacity',
};

export default function KpiScorecardRow({ summary, isLoading }) {
  const safeSummary = summary || {
    totalResponses: 0,
    totalGuests: 0,
    accepted: 0,
    declined: 0,
  };

  const cards = [
    {
      id: 'responses',
      label: 'Total Responses',
      value: safeSummary.totalResponses,
      sublabel: 'Submitted RSVP forms',
      icon: ClipboardList,
      accentBg: 'bg-[#F5EFE6]/90 border-[#E5D8C5]',
      iconColor: 'text-[#9E8260]',
    },
    {
      id: 'guests',
      label: 'Total Guests Attending',
      value: safeSummary.totalGuests,
      sublabel: 'Confirmed headcount',
      icon: Users,
      accentBg: 'bg-[#FAF0F0]/90 border-[#EBD4D4]',
      iconColor: 'text-[#B88282]',
    },
    {
      id: 'accepted',
      label: 'Joyfully Accepts',
      value: safeSummary.accepted,
      sublabel: 'Parties attending',
      icon: HeartHandshake,
      accentBg: 'bg-emerald-50/90 border-emerald-200/80',
      iconColor: 'text-emerald-700',
    },
    {
      id: 'declined',
      label: 'Regretfully Declines',
      value: safeSummary.declined,
      sublabel: 'Unable to attend',
      icon: MailX,
      accentBg: 'bg-rose-50/90 border-rose-200/80',
      iconColor: 'text-rose-700',
    },
  ];

  return (
    <section
      aria-label="RSVP Key Metrics"
      className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4"
    >
      {cards.map((card, index) => {
        const Icon = card.icon;
        return (
          <motion.div
            key={card.id}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{
              duration: 0.35,
              delay: index * 0.05,
              ease: [0.22, 1, 0.36, 1],
            }}
            style={GPU_STYLE}
            className="rounded-2xl backdrop-blur-xl bg-white/65 border border-white/80 shadow-glass p-5 flex flex-col justify-between"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#7A6E65]">
                  {card.label}
                </p>
                <div className="mt-2 flex items-baseline gap-2">
                  {isLoading ? (
                    <div className="h-9 w-16 rounded-lg bg-[#EAE2D8]/70 animate-pulse" />
                  ) : (
                    <span className="font-sans text-3xl sm:text-4xl font-semibold tracking-tight text-[#2C2724] tabular-nums leading-none">
                      {card.value}
                    </span>
                  )}
                </div>
              </div>

              <div
                className={`w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 ${card.accentBg}`}
              >
                <Icon className={`w-5 h-5 ${card.iconColor}`} />
              </div>
            </div>

            <p className="mt-3 text-xs text-[#8C7D73] font-medium">{card.sublabel}</p>
          </motion.div>
        );
      })}
    </section>
  );
}
