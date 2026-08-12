import { type FormEvent, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { authHeaders } from '../auth/storage';
import { useAuth } from '../auth/AuthContext';

const BACKEND_URL = (import.meta as any).env?.VITE_API_URL || 'http://localhost:5000';

const PROFESSIONS = [
  'IT',
  'Marketing',
  'HR',
  'Finance',
  'Business Analysis',
  'Product Management',
  'Sales',
  'Data Science',
];

export default function InterviewSetup() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [profession, setProfession] = useState('IT');
  const [jobTitle, setJobTitle] = useState('');
  const [jobDescription, setJobDescription] = useState('');
  const [difficulty, setDifficulty] = useState('Mid');
  const [cvFile, setCvFile] = useState<File | null>(null);
  const [cvText, setCvText] = useState('');
  const [useSavedCv, setUseSavedCv] = useState(Boolean(user?.hasCv));
  const [isStarting, setIsStarting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setUseSavedCv(Boolean(user?.hasCv));
  }, [user?.hasCv]);

  const handleStart = async (event: FormEvent) => {
    event.preventDefault();
    setError(null);

    if (!jobTitle.trim() || !jobDescription.trim()) {
      setError('Job title and job description are required.');
      return;
    }

    const hasNewCv = Boolean(cvFile || cvText.trim());
    if (!hasNewCv && !(useSavedCv && user?.hasCv)) {
      setError('Upload a CV, paste CV text, or use the CV saved on your profile.');
      return;
    }

    try {
      setIsStarting(true);
      const formData = new FormData();
      formData.append('profession', profession);
      formData.append('jobTitle', jobTitle.trim());
      formData.append('jobDescription', jobDescription.trim());
      formData.append('difficulty', difficulty);
      if (useSavedCv && user?.hasCv && !hasNewCv) {
        formData.append('useSavedCv', 'true');
      }
      if (cvText.trim()) {
        formData.append('cvText', cvText.trim());
      }
      if (cvFile) {
        formData.append('cv', cvFile);
      }

      const response = await axios.post(`${BACKEND_URL}/api/sessions/start`, formData, {
        headers: { 'Content-Type': 'multipart/form-data', ...authHeaders() },
      });

      if (!response.data?.success || !response.data?.data?.sessionId) {
        throw new Error(response.data?.message || 'Unable to create interview session.');
      }

      navigate(`/interview/${response.data.data.sessionId}`, {
        state: {
          initialGreeting: response.data.data.initialGreeting,
          jobTitle: response.data.data.jobTitle,
          profession: response.data.data.profession,
          usedFallbackAi: response.data.data.usedFallbackAi,
        },
      });
    } catch (err: any) {
      console.error(err);
      setError(err?.response?.data?.message || err?.message || 'Unable to start interview.');
    } finally {
      setIsStarting(false);
    }
  };

  return (
    <div className="mx-auto flex w-full max-w-4xl flex-col gap-8">
      <header className="rounded-[2rem] border border-slate-800 bg-slate-900/40 p-8 sm:p-10">
        <p className="text-xs font-semibold uppercase tracking-widest text-cyan-400">Live Interview</p>
        <h1 className="mt-3 text-3xl font-bold text-white sm:text-4xl lg:text-5xl">
          Start a personalized AI interview
        </h1>
        <p className="mt-3 max-w-2xl text-base leading-relaxed text-slate-400 sm:text-lg">
          Choose your profession, describe the role, and upload your CV. We will create a private
          session and open the interview room automatically — no session ID needed.
        </p>
      </header>

      <form
        onSubmit={handleStart}
        className="space-y-6 rounded-[2rem] border border-slate-800 bg-slate-900/40 p-6 sm:p-8 lg:p-10"
      >
        <div className="grid gap-5 sm:grid-cols-2">
          <label className="flex flex-col gap-2 text-sm text-slate-300">
            Profession
            <select
              value={profession}
              onChange={(event) => setProfession(event.target.value)}
              className="rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-slate-100 outline-none transition focus:border-cyan-400"
            >
              {PROFESSIONS.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </label>

          <label className="flex flex-col gap-2 text-sm text-slate-300">
            Difficulty
            <select
              value={difficulty}
              onChange={(event) => setDifficulty(event.target.value)}
              className="rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-slate-100 outline-none transition focus:border-cyan-400"
            >
              <option>Junior</option>
              <option>Mid</option>
              <option>Senior</option>
            </select>
            <span className="text-xs text-slate-500">
              Questions are selected and ordered for this level (warmup → core → stretch).
            </span>
          </label>
        </div>

        <label className="flex flex-col gap-2 text-sm text-slate-300">
          Job title
          <input
            value={jobTitle}
            onChange={(event) => setJobTitle(event.target.value)}
            placeholder="e.g. Software Engineer"
            className="rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-slate-100 outline-none transition focus:border-cyan-400"
            required
          />
        </label>

        <label className="flex flex-col gap-2 text-sm text-slate-300">
          Job description
          <textarea
            value={jobDescription}
            onChange={(event) => setJobDescription(event.target.value)}
            rows={5}
            placeholder="Paste the job description the interview should target."
            className="resize-y rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-slate-100 outline-none transition focus:border-cyan-400"
            required
          />
        </label>

        {user?.hasCv && (
          <label className="flex items-center gap-3 rounded-2xl border border-slate-800 bg-slate-950/70 px-4 py-3 text-sm text-slate-300">
            <input
              type="checkbox"
              checked={useSavedCv && !cvFile && !cvText.trim()}
              onChange={(event) => setUseSavedCv(event.target.checked)}
              className="h-4 w-4 rounded border-slate-600"
            />
            <span>
              Use saved profile CV ({user.cvFilename || 'saved CV'})
              {' · '}
              <Link to="/profile" className="text-cyan-300 hover:text-cyan-200">
                manage on profile
              </Link>
            </span>
          </label>
        )}

        <div className="grid gap-5 lg:grid-cols-2">
          <label className="flex flex-col gap-2 text-sm text-slate-300">
            Upload CV (PDF, DOCX, or TXT)
            <input
              type="file"
              accept=".pdf,.doc,.docx,.txt,.md,application/pdf,text/plain"
              onChange={(event) => {
                setCvFile(event.target.files?.[0] || null);
                setUseSavedCv(false);
              }}
              className="rounded-xl border border-dashed border-slate-700 bg-slate-950 px-4 py-3 text-slate-200 file:mr-4 file:rounded-full file:border-0 file:bg-cyan-400 file:px-4 file:py-2 file:text-sm file:font-semibold file:text-black"
            />
            {cvFile && <span className="text-xs text-slate-500">Selected: {cvFile.name}</span>}
          </label>

          <label className="flex flex-col gap-2 text-sm text-slate-300">
            Or paste CV text
            <textarea
              value={cvText}
              onChange={(event) => {
                setCvText(event.target.value);
                setUseSavedCv(false);
              }}
              rows={5}
              placeholder="Paste resume content here if you prefer not to upload a file."
              className="resize-y rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-slate-100 outline-none transition focus:border-cyan-400"
            />
          </label>
        </div>

        {error && (
          <div className="rounded-2xl border border-rose-700/60 bg-rose-950/50 p-4 text-sm text-rose-200">
            {error}
          </div>
        )}

        <button
          type="submit"
          disabled={isStarting}
          className="w-full rounded-full bg-cyan-400 px-6 py-4 text-sm font-semibold text-black transition hover:bg-cyan-300 disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto sm:px-10"
        >
          {isStarting ? 'Creating your session...' : 'Start Interview'}
        </button>
      </form>
    </div>
  );
}
