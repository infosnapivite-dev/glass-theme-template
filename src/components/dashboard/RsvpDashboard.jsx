import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { motion } from 'framer-motion';
import {
  ArrowLeft,
  RefreshCw,
  Download,
  AlertTriangle,
  Lock,
  Unlock,
  Clock,
  Eye,
  EyeOff,
} from 'lucide-react';
import GlassBackground from '../GlassBackground';
import KpiScorecardRow from './KpiScorecardRow';
import AttendanceBreakdown from './AttendanceBreakdown';
import GuestTable from './GuestTable';
import {
  fetchRsvpDashboard,
  getEnvDashboardKey,
  isDashboardConfigured,
} from '../../services/rsvpApi';

const GPU_STYLE = {
  transform: 'translate3d(0, 0, 0)',
  backfaceVisibility: 'hidden',
  willChange: 'transform, opacity',
};

const STATUS_FILTERS = ['All', 'Joyfully Accepts', 'Regretfully Declines'];
const AUTO_REFRESH_INTERVAL_MS = 10 * 60 * 1000;

function escapeCsvCell(value) {
  const str = String(value ?? '');
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export default function RsvpDashboard({ onBackToInvitation }) {
  const [data, setData] = useState({
    summary: { totalResponses: 0, totalGuests: 0, accepted: 0, declined: 0 },
    rows: [],
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [lastSyncedAt, setLastSyncedAt] = useState(null);
  const [statusFilter, setStatusFilter] = useState('All');

  // Secret-key / privacy gate state
  const accessKeyRef = useRef(getEnvDashboardKey());
  const [keyInput, setKeyInput] = useState('');
  const [showKey, setShowKey] = useState(false);
  const [isLocked, setIsLocked] = useState(false);

  const loadDashboard = useCallback(async ({ signal, overrideKey } = {}) => {
    const keyToUse = overrideKey !== undefined ? overrideKey : accessKeyRef.current;
    setLoading(true);
    setError(null);

    try {
      const result = await fetchRsvpDashboard({ key: keyToUse, signal });
      setData(result);
      setLastSyncedAt(new Date());
      setIsLocked(false);
    } catch (err) {
      if (err?.name === 'AbortError') return;
      if (err?.code === 'UNAUTHORIZED') {
        setIsLocked(true);
        if (!keyToUse) {
          setError(null);
          return;
        }
        setError({
          message: 'Incorrect password. Please try again.',
          code: 'UNAUTHORIZED',
        });
        return;
      }
      setError({
        message: err?.message || 'Unable to load RSVP data.',
        code: err?.code || 'API_ERROR',
      });
    } finally {
      setLoading(false);
    }
  }, []);

  // Initial fetch on mount only
  useEffect(() => {
    const controller = new AbortController();
    loadDashboard({ signal: controller.signal });
    return () => controller.abort();
  }, [loadDashboard]);

  // Automatic refresh every 10 minutes
  useEffect(() => {
    if (isLocked) return undefined;
    const intervalId = setInterval(() => {
      loadDashboard();
    }, AUTO_REFRESH_INTERVAL_MS);
    return () => clearInterval(intervalId);
  }, [isLocked, loadDashboard]);

  // Filtered guest rows by attendance status
  const filteredRows = useMemo(() => {
    if (statusFilter === 'All') return data.rows;
    return data.rows.filter((row) => {
      const statusLower = row.status.toLowerCase();
      if (statusFilter === 'Joyfully Accepts') return statusLower.includes('accept');
      if (statusFilter === 'Regretfully Declines') return statusLower.includes('decline');
      return true;
    });
  }, [data.rows, statusFilter]);

  const handleUnlockSubmit = (e) => {
    e.preventDefault();
    const trimmed = keyInput.trim();
    if (!trimmed) return;
    accessKeyRef.current = trimmed;
    setKeyInput('');
    loadDashboard({ overrideKey: trimmed });
  };

  const handleLock = () => {
    accessKeyRef.current = '';
    setKeyInput('');
    setError(null);
    setIsLocked(true);
  };

  const handleExportData = () => {
    const headers = [
      'Timestamp',
      'Your name',
      'Will You Be Joining Us ?',
      'How Many Guests Will be Attending ?',
      'Additional name',
    ];
    const lines = [
      headers.map(escapeCsvCell).join(','),
      ...filteredRows.map((row) =>
        [
          row.timestamp,
          row.name,
          row.status,
          row.guestCount,
          row.additionalNames,
        ]
          .map(escapeCsvCell)
          .join(',')
      ),
    ];
    const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `rsvp-guests-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const formattedLastSynced = lastSyncedAt
    ? lastSyncedAt.toLocaleTimeString(undefined, {
      hour: 'numeric',
      minute: '2-digit',
      second: '2-digit',
    })
    : 'Not synced yet';

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto overflow-x-hidden bg-[#FAF8F5] text-[#2C2724] font-sans antialiased">
      {/* Soft Pastel Glass Backdrop */}
      <div className="fixed inset-0 pointer-events-none z-0">
        <GlassBackground />
      </div>

      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
        {/* Header Bar */}
        <motion.header
          initial={{ opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
          style={GPU_STYLE}
          className="rounded-2xl backdrop-blur-xl bg-white/70 border border-white/85 shadow-glass p-4 sm:p-6 space-y-4"
        >
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
            {/* Title & Back Link */}
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                {onBackToInvitation && (
                  <button
                    type="button"
                    onClick={onBackToInvitation}
                    className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/80 hover:bg-white border border-white text-xs font-medium text-[#2C2724] shadow-2xs transition-colors cursor-pointer"
                  >
                    <ArrowLeft className="w-3.5 h-3.5 text-[#CFA4A4]" />
                    <span>Invitation</span>
                  </button>
                )}
                <span className="inline-flex items-center px-3 py-1 rounded-full bg-[#FAF0F0]/90 border border-[#EBD4D4] text-[11px] font-medium text-[#7A6A5E]">
                  Aarav &amp; Ananya
                </span>
              </div>

              <h1 className="font-cormorant text-3xl sm:text-4xl font-semibold tracking-wide text-[#2C2724]">
                RSVP &amp; Guest Dashboard
              </h1>
              <div className="flex flex-wrap items-center gap-3 text-xs text-[#7A6E65]">
                <span className="inline-flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-[#9E8260]" />
                  <span>Last updated: {formattedLastSynced}</span>
                </span>
              </div>
            </div>

            {/* Action Controls */}
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => loadDashboard()}
                disabled={loading || isLocked}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#2C2724] hover:bg-[#3D3632] text-white text-xs font-semibold shadow-sm transition-colors cursor-pointer disabled:opacity-60"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
                <span>{loading ? 'Refreshing...' : 'Refresh'}</span>
              </button>

              <button
                type="button"
                onClick={handleExportData}
                disabled={filteredRows.length === 0 || isLocked}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-white/85 hover:bg-white border border-white text-xs font-semibold text-[#2C2724] shadow-2xs transition-colors cursor-pointer disabled:opacity-50"
              >
                <Download className="w-3.5 h-3.5 text-[#B88282]" />
                <span>Export Data</span>
              </button>

              {!isLocked && (
                <button
                  type="button"
                  onClick={handleLock}
                  title="Lock guest details"
                  className="inline-flex items-center gap-1 px-3 py-2 rounded-full bg-white/75 hover:bg-white border border-white text-xs font-medium text-[#6E645F] transition-colors cursor-pointer"
                >
                  <Lock className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Lock</span>
                </button>
              )}
            </div>
          </div>

          {/* Status Filter Toolbar */}
          {!isLocked && (
            <div className="pt-3 border-t border-[#EAE2D8]/60 flex flex-wrap items-center justify-between gap-3">
              <div
                className="flex flex-wrap items-center gap-2"
                role="group"
                aria-label="Filter by attendance status"
              >
                {STATUS_FILTERS.map((status) => {
                  const active = statusFilter === status;
                  return (
                    <button
                      key={status}
                      type="button"
                      onClick={() => setStatusFilter(status)}
                      className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-colors cursor-pointer border ${active
                        ? 'bg-[#2C2724] text-white border-[#2C2724]'
                        : 'bg-white/75 text-[#5A4F48] border-white/90 hover:bg-white'
                        }`}
                    >
                      {status}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </motion.header>

        {/* Error / Setup Fallback Banner */}
        {error && !isLocked && (
          <div
            role="alert"
            className="rounded-2xl backdrop-blur-xl bg-rose-50/90 border border-rose-200 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 shadow-sm"
          >
            <div className="flex items-start gap-3">
              <AlertTriangle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
              <div className="space-y-1">
                <h2 className="text-sm font-semibold text-rose-950">
                  {error.code === 'NOT_CONFIGURED'
                    ? 'Apps Script Endpoint Not Configured'
                    : 'Unable to Sync RSVP Data'}
                </h2>
                <p className="text-xs text-rose-800 leading-relaxed">{error.message}</p>
                {!isDashboardConfigured() && (
                  <p className="text-xs text-rose-700">
                    Deploy <code className="px-1 py-0.5 rounded bg-white/80 font-mono">apps-script/Code.gs</code> as a Web App and add{' '}
                    <code className="px-1 py-0.5 rounded bg-white/80 font-mono">VITE_APPS_SCRIPT_URL</code> to your{' '}
                    <code className="px-1 py-0.5 rounded bg-white/80 font-mono">.env</code> file.
                  </p>
                )}
              </div>
            </div>
            <button
              type="button"
              onClick={() => loadDashboard()}
              className="px-4 py-2 rounded-full bg-rose-700 hover:bg-rose-800 text-white text-xs font-semibold shrink-0 cursor-pointer transition-colors"
            >
              Retry Sync
            </button>
          </div>
        )}

        {/* Secret-Key / Privacy Gate */}
        {isLocked ? (
          <motion.section
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
            style={GPU_STYLE}
            className="max-w-md mx-auto rounded-2xl backdrop-blur-xl bg-white/75 border border-white/90 shadow-glass p-6 sm:p-8 text-center space-y-4"
          >
            <div className="w-12 h-12 rounded-2xl bg-[#FAF0F0] border border-[#EBD4D4] mx-auto flex items-center justify-center">
              <Lock className="w-5 h-5 text-[#B88282]" />
            </div>
            <div>
              <h2 className="font-cormorant text-2xl font-semibold text-[#2C2724]">
                Dashboard is Locked
              </h2>
              <p className="text-xs text-[#7A6E65] mt-1">
                Enter your dashboard access key to view live RSVP headcounts and guest details.
              </p>
            </div>

            {error && (
              <p className="text-xs font-medium text-rose-600 bg-rose-50 border border-rose-200 rounded-xl px-3 py-2">
                {error.message}
              </p>
            )}

            <form onSubmit={handleUnlockSubmit} className="space-y-3">
              <div className="relative">
                <input
                  type={showKey ? 'text' : 'password'}
                  value={keyInput}
                  onChange={(e) => setKeyInput(e.target.value)}
                  placeholder="Enter password"
                  aria-label="Dashboard access key"
                  className="w-full pl-4 pr-10 py-2.5 rounded-xl bg-white/85 border border-[#EAE2D8] text-sm text-[#2C2724] outline-none focus:ring-2 focus:ring-[#CFA4A4]/60"
                />
                <button
                  type="button"
                  onClick={() => setShowKey((prev) => !prev)}
                  aria-label={showKey ? 'Hide key' : 'Show key'}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[#8C7D73] hover:text-[#2C2724] cursor-pointer"
                >
                  {showKey ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              <button
                type="submit"
                disabled={!keyInput.trim() || loading}
                className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-full bg-[#2C2724] hover:bg-[#3D3632] text-white text-xs font-semibold transition-colors cursor-pointer disabled:opacity-50"
              >
                <Unlock className="w-3.5 h-3.5" />
                <span>{loading ? 'Verifying...' : 'Unlock'}</span>
              </button>
            </form>
          </motion.section>
        ) : (
          <>
            {/* KPI Scorecard Row */}
            <KpiScorecardRow summary={data.summary} isLoading={loading} />

            {/* Attendance Breakdown */}
            <AttendanceBreakdown summary={data.summary} />

            {/* Guest Data Table */}
            <GuestTable
              rows={filteredRows}
              totalRows={data.rows.length}
              isLoading={loading}
              onClearFilters={() => setStatusFilter('All')}
            />
          </>
        )}
      </div>
    </div>
  );
}
