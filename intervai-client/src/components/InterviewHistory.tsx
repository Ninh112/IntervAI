import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import axios from 'axios';
import { authHeaders } from '../auth/storage';

const BACKEND_URL = (import.meta as any).env?.VITE_API_URL || 'http://localhost:5000';

type HistorySession = {
  _id: string;
  profession: string;
  job_title: string;
  difficulty: string;
  status: 'pending' | 'in_progress' | 'completed';
  overall_score: number;
  summary: string;
  created_at: string;
};

type StatusFilter = 'all' | 'completed' | 'in_progress' | 'pending';

const STATUS_STYLES: Record<HistorySession['status'], string> = {
  completed: 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300',
  in_progress: 'border-cyan-500/30 bg-cyan-500/10 text-cyan-300',
  pending: 'border-slate-600 bg-slate-800/80 text-slate-300',
};

function formatDate(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 'Unknown date';
  return date.toLocaleString(undefined, {
    dateStyle: 'medium',
    timeStyle: 'short',
  });
}

export default function InterviewHistory() {
  const [sessions, setSessions] = useState<HistorySession[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');

  useEffect(() => {
    const fetchHistory = async () => {
      try {
        setIsLoading(true);
        setError(null);
        const response = await axios.get(`${BACKEND_URL}/api/sessions`, {
          headers: authHeaders(),
        });
        setSessions(response.data?.data?.sessions || []);
      } catch (err) {
        console.error(err);
        setError('Unable to load interview history.');
      } finally {
        setIsLoading(false);
      }
    };

    fetchHistory();
  }, []);

  const filteredSessions = useMemo(() => {
    if (statusFilter === 'all') return sessions;
    return sessions.filter((session) => session.status === statusFilter);
  }, [sessions, statusFilter]);

  const completedCount = sessions.filter((s) => s.status === 'completed').length;

  return (
    <div className="w-full space-y-6 rounded-[2rem] border border-slate-800 bg-slate-950/90 p-6 shadow-2xl shadow-slate-950/40 sm:p-8">
      <div className="rounded-[2rem] border border-slate-800 bg-slate-900/90 p-8 shadow-xl shadow-slate-950/30">
        <p className="text-sm uppercase tracking-[0.35em] text-cyan-300/80">Interview History</p>
        <h1 className="mt-3 text-4xl font-semibold text-slate-100">Past session results</h1>
        <p className="mt-3 max-w-2xl text-slate-400">
          Review scores and summaries from previous interviews. Open any completed session for the
          full AI evaluation.
        </p>
        <div className="mt-6 flex flex-wrap gap-3 text-sm text-slate-300">
          <span className="rounded-full border border-slate-700 bg-slate-950/70 px-4 py-2">
            {sessions.length} total
          </span>
          <span className="rounded-full border border-emerald-500/30 bg-emerald-500/10 px-4 py-2 text-emerald-300">
            {completedCount} completed
          </span>
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        {(
          [
            { id: 'all', label: 'All' },
            { id: 'completed', label: 'Completed' },
            { id: 'in_progress', label: 'In progress' },
            { id: 'pending', label: 'Pending' },
          ] as const
        ).map((filter) => (
          <button
            key={filter.id}
            type="button"
            onClick={() => setStatusFilter(filter.id)}
            className={`rounded-full px-4 py-2 text-sm font-medium transition ${
              statusFilter === filter.id
                ? 'bg-cyan-400 text-black shadow-[0_0_16px_rgba(34,211,238,0.2)]'
                : 'border border-slate-700 bg-slate-900/80 text-slate-200 hover:border-cyan-400/40'
            }`}
          >
            {filter.label}
          </button>
        ))}
      </div>

      {isLoading && (
        <div className="rounded-3xl border border-slate-800 bg-slate-950/90 p-8 text-slate-300">
          Loading interview history...
        </div>
      )}

      {error && (
        <div className="rounded-3xl border border-rose-700 bg-rose-950/80 p-6 text-rose-200">
          {error}
        </div>
      )}

      {!isLoading && !error && filteredSessions.length === 0 && (
        <div className="rounded-3xl border border-slate-800 bg-slate-900/80 p-10 text-center">
          <p className="text-lg font-semibold text-slate-100">No interviews yet</p>
          <p className="mt-2 text-slate-400">
            Start a live interview to build your history of scores and feedback.
          </p>
          <Link
            to="/interview"
            className="mt-6 inline-flex rounded-full bg-cyan-400 px-5 py-2.5 text-sm font-semibold text-black transition hover:bg-cyan-300"
          >
            Launch interview
          </Link>
        </div>
      )}

      {!isLoading && !error && filteredSessions.length > 0 && (
        <div className="space-y-4">
          {filteredSessions.map((session) => {
            const canViewResult = session.status === 'completed';
            const statusLabel = session.status.replace('_', ' ');

            return (
              <div
                key={session._id}
                className="rounded-3xl border border-slate-800 bg-slate-900/90 p-6 shadow-lg shadow-slate-950/10 transition hover:border-cyan-400/25"
              >
                <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
                  <div className="min-w-0 flex-1 space-y-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`rounded-full border px-3 py-1 text-[11px] font-semibold uppercase tracking-widest ${STATUS_STYLES[session.status]}`}
                      >
                        {statusLabel}
                      </span>
                      <span className="rounded-full border border-slate-700 bg-slate-950/70 px-3 py-1 text-[11px] font-semibold uppercase tracking-widest text-slate-400">
                        {session.profession}
                      </span>
                      <span className="rounded-full border border-slate-700 bg-slate-950/70 px-3 py-1 text-[11px] font-semibold uppercase tracking-widest text-slate-400">
                        {session.difficulty}
                      </span>
                    </div>

                    <div>
                      <h2 className="text-2xl font-semibold text-white">{session.job_title}</h2>
                      <p className="mt-1 text-sm text-slate-400">{formatDate(session.created_at)}</p>
                    </div>

                    {session.summary ? (
                      <p className="line-clamp-2 text-sm leading-relaxed text-slate-300">
                        {session.summary}
                      </p>
                    ) : (
                      <p className="text-sm text-slate-500">
                        {canViewResult
                          ? 'No summary available for this session.'
                          : 'Finish the interview to generate an AI evaluation.'}
                      </p>
                    )}
                  </div>

                  <div className="flex shrink-0 flex-col items-start gap-3 lg:items-end">
                    <div className="rounded-2xl border border-slate-800 bg-slate-950/80 px-5 py-4 text-left lg:text-right">
                      <p className="text-[11px] font-semibold uppercase tracking-widest text-slate-500">
                        Score
                      </p>
                      <p className="mt-1 text-3xl font-semibold text-emerald-300">
                        {canViewResult ? `${session.overall_score}/10` : '—'}
                      </p>
                    </div>

                    {canViewResult ? (
                      <Link
                        to={`/result/${session._id}`}
                        className="rounded-full bg-cyan-400 px-5 py-2.5 text-sm font-semibold text-black transition hover:bg-cyan-300"
                      >
                        View results
                      </Link>
                    ) : (
                      <Link
                        to={`/interview/${session._id}`}
                        className="rounded-full border border-slate-700 bg-slate-950/80 px-5 py-2.5 text-sm font-semibold text-slate-200 transition hover:border-cyan-400/40"
                      >
                        Resume interview
                      </Link>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
