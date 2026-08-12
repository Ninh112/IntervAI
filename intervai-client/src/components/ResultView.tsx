import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import axios from 'axios';
import { authHeaders } from '../auth/storage';

const BACKEND_URL = (import.meta as any).env?.VITE_API_URL || 'http://localhost:5000';

type Evaluation = {
  strengths: string;
  weaknesses: string;
  suggestions: string;
  overall_score: number;
  summary: string;
};

export default function ResultView() {
  const { sessionId } = useParams();
  const navigate = useNavigate();
  const [evaluation, setEvaluation] = useState<Evaluation | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!sessionId) {
      setError('Session not found.');
      setIsLoading(false);
      return;
    }

    const fetchResult = async () => {
      try {
        setIsLoading(true);
        const response = await axios.get(`${BACKEND_URL}/api/sessions/${sessionId}/result`, {
          headers: authHeaders(),
        });
        setEvaluation(response.data.data.session.evaluation || null);
      } catch (err) {
        console.error(err);
        setError('Unable to fetch interview result.');
      } finally {
        setIsLoading(false);
      }
    };

    fetchResult();
  }, [sessionId]);

  return (
    <div className="w-full space-y-6 rounded-[2rem] border border-slate-800 bg-slate-950/90 p-6 shadow-2xl shadow-slate-950/40">
      <div className="flex flex-wrap gap-3">
        <button
          type="button"
          onClick={() => navigate('/history')}
          className="rounded-3xl border border-slate-700 bg-slate-900/80 px-4 py-3 text-sm text-slate-200 transition hover:border-cyan-400/40"
        >
          Back to history
        </button>
        <button
          type="button"
          onClick={() => navigate('/')}
          className="rounded-3xl border border-slate-700 bg-slate-900/80 px-4 py-3 text-sm text-slate-200 transition hover:border-cyan-400/40"
        >
          Back to dashboard
        </button>
      </div>

      <div className="rounded-[2rem] border border-slate-800 bg-slate-900/90 p-8 shadow-xl shadow-slate-950/30">
        <p className="text-sm uppercase tracking-[0.35em] text-cyan-300/80">Interview Result</p>
        <h1 className="mt-3 text-4xl font-semibold text-slate-100">AI Evaluation Summary</h1>
        <p className="mt-3 text-slate-400">Review your strengths, weaknesses, and improvement suggestions from the live interview evaluation.</p>
      </div>

      {isLoading && (
        <div className="rounded-3xl border border-slate-800 bg-slate-950/90 p-8 text-slate-300">Loading evaluation...</div>
      )}

      {error && <div className="rounded-3xl border border-rose-700 bg-rose-950/80 p-6 text-rose-200">{error}</div>}

      {evaluation && (
        <div className="grid gap-6 lg:grid-cols-3">
          <div className="rounded-3xl border border-slate-800 bg-slate-900/90 p-6 text-slate-100 shadow-lg shadow-slate-950/10">
            <h2 className="text-lg font-semibold text-white">Overall Score</h2>
            <p className="mt-4 text-5xl font-semibold text-emerald-300">{evaluation.overall_score}/10</p>
          </div>
          <div className="lg:col-span-2 space-y-6">
            <div className="rounded-3xl border border-slate-800 bg-slate-900/90 p-6 text-slate-100 shadow-lg shadow-slate-950/10">
              <h3 className="text-lg font-semibold text-white">Strengths</h3>
              <p className="mt-3 text-slate-300">{evaluation.strengths}</p>
            </div>
            <div className="rounded-3xl border border-slate-800 bg-slate-900/90 p-6 text-slate-100 shadow-lg shadow-slate-950/10">
              <h3 className="text-lg font-semibold text-white">Weaknesses</h3>
              <p className="mt-3 text-slate-300">{evaluation.weaknesses}</p>
            </div>
            <div className="rounded-3xl border border-slate-800 bg-slate-900/90 p-6 text-slate-100 shadow-lg shadow-slate-950/10">
              <h3 className="text-lg font-semibold text-white">Improvement Suggestions</h3>
              <p className="mt-3 text-slate-300">{evaluation.suggestions}</p>
            </div>
          </div>
        </div>
      )}

      {evaluation && (
        <div className="rounded-3xl border border-slate-800 bg-slate-950/90 p-6 text-slate-300 shadow-inner shadow-slate-950/20">
          <h3 className="text-lg font-semibold text-white">Summary</h3>
          <p className="mt-3 leading-7">{evaluation.summary}</p>
        </div>
      )}
    </div>
  );
}
