import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { useAuth } from '../auth/AuthContext';
import { authHeaders } from '../auth/storage';

const BACKEND_URL = import.meta.env?.VITE_API_URL || 'http://localhost:5000';

const resolveAssetUrl = (path) => {
  if (!path) return '';
  if (path.startsWith('http://') || path.startsWith('https://')) return path;
  return `${BACKEND_URL}${path}`;
};

const formatDate = (value) => {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 'Unknown date';
  return date.toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' });
};

export default function ProfilePage() {
  const { user, logout, updateUser } = useAuth();
  const navigate = useNavigate();
  const [name, setName] = useState(user?.name || '');
  const [profileUser, setProfileUser] = useState(user);
  const [interviews, setInterviews] = useState([]);
  const [quizzes, setQuizzes] = useState([]);
  const [cvText, setCvText] = useState('');
  const [cvFile, setCvFile] = useState(null);
  const [avatarFile, setAvatarFile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState(null);
  const [error, setError] = useState(null);

  const avatarUrl = useMemo(
    () => resolveAssetUrl(profileUser?.avatarUrl || user?.avatarUrl || ''),
    [profileUser, user]
  );

  const loadProfile = async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await axios.get(`${BACKEND_URL}/api/profile`, {
        headers: authHeaders(),
      });
      const data = response.data?.data;
      setProfileUser(data?.user || null);
      setName(data?.user?.name || '');
      setInterviews(data?.interviews || []);
      setQuizzes(data?.quizzes || []);
      if (data?.user) {
        updateUser(data.user);
      }
    } catch (err) {
      console.error(err);
      setError(err?.response?.data?.message || 'Unable to load profile.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadProfile();
  }, []);

  const handleSaveName = async (event) => {
    event.preventDefault();
    try {
      setSaving(true);
      setMessage(null);
      setError(null);
      const response = await axios.patch(
        `${BACKEND_URL}/api/profile`,
        { name },
        { headers: authHeaders() }
      );
      const nextUser = response.data?.data?.user;
      setProfileUser(nextUser);
      updateUser(nextUser);
      setMessage('Profile name updated.');
    } catch (err) {
      setError(err?.response?.data?.message || 'Unable to update name.');
    } finally {
      setSaving(false);
    }
  };

  const handleAvatarUpload = async (event) => {
    event.preventDefault();
    if (!avatarFile) {
      setError('Choose an image file first.');
      return;
    }
    try {
      setSaving(true);
      setMessage(null);
      setError(null);
      const formData = new FormData();
      formData.append('avatar', avatarFile);
      const response = await axios.post(`${BACKEND_URL}/api/profile/avatar`, formData, {
        headers: { ...authHeaders(), 'Content-Type': 'multipart/form-data' },
      });
      const nextUser = response.data?.data?.user;
      setProfileUser(nextUser);
      updateUser(nextUser);
      setAvatarFile(null);
      setMessage('Avatar updated.');
    } catch (err) {
      setError(err?.response?.data?.message || 'Unable to upload avatar.');
    } finally {
      setSaving(false);
    }
  };

  const handleSaveCv = async (event) => {
    event.preventDefault();
    if (!cvFile && !cvText.trim()) {
      setError('Upload a CV file or paste CV text.');
      return;
    }
    try {
      setSaving(true);
      setMessage(null);
      setError(null);
      const formData = new FormData();
      if (cvText.trim()) formData.append('cvText', cvText.trim());
      if (cvFile) formData.append('cv', cvFile);
      const response = await axios.post(`${BACKEND_URL}/api/profile/cv`, formData, {
        headers: { ...authHeaders(), 'Content-Type': 'multipart/form-data' },
      });
      const nextUser = response.data?.data?.user;
      setProfileUser(nextUser);
      updateUser(nextUser);
      setCvFile(null);
      setCvText('');
      setMessage('CV saved to your account.');
    } catch (err) {
      setError(err?.response?.data?.message || 'Unable to save CV.');
    } finally {
      setSaving(false);
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/login', { replace: true });
  };

  if (loading) {
    return (
      <div className="rounded-[2rem] border border-slate-800 bg-slate-950/90 p-8 text-slate-300">
        Loading profile...
      </div>
    );
  }

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-8">
      <header className="rounded-[2rem] border border-slate-800 bg-slate-900/40 p-8 sm:p-10">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-center gap-5">
            <div className="flex h-24 w-24 items-center justify-center overflow-hidden rounded-full border border-cyan-400/30 bg-slate-950 text-3xl font-semibold text-cyan-300">
              {avatarUrl ? (
                <img src={avatarUrl} alt={profileUser?.name || 'Avatar'} className="h-full w-full object-cover" />
              ) : (
                (profileUser?.name || 'U').slice(0, 1).toUpperCase()
              )}
            </div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-widest text-cyan-400">Your profile</p>
              <h1 className="mt-2 text-3xl font-bold text-white sm:text-4xl">{profileUser?.name}</h1>
              <p className="mt-2 text-slate-400">{profileUser?.email}</p>
              <p className="mt-1 text-sm text-slate-500">
                CV on file: {profileUser?.hasCv ? profileUser.cvFilename || 'Saved CV' : 'None yet'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            className="rounded-full bg-rose-500 px-6 py-3 text-sm font-semibold text-white transition hover:bg-rose-400"
          >
            Log out
          </button>
        </div>
      </header>

      {(message || error) && (
        <div
          className={`rounded-2xl border p-4 text-sm ${
            error
              ? 'border-rose-700/60 bg-rose-950/50 text-rose-200'
              : 'border-emerald-500/30 bg-emerald-500/10 text-emerald-200'
          }`}
        >
          {error || message}
        </div>
      )}

      <section className="grid gap-6 lg:grid-cols-2">
        <form
          onSubmit={handleSaveName}
          className="space-y-4 rounded-[2rem] border border-slate-800 bg-slate-900/40 p-6 sm:p-8"
        >
          <h2 className="text-xl font-semibold text-white">Account details</h2>
          <label className="block space-y-2 text-sm text-slate-300">
            <span>Display name</span>
            <input
              value={name}
              onChange={(event) => setName(event.target.value)}
              className="w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-slate-100 outline-none focus:border-cyan-400"
            />
          </label>
          <button
            type="submit"
            disabled={saving}
            className="rounded-full bg-cyan-400 px-5 py-3 text-sm font-semibold text-slate-950 transition hover:bg-cyan-300 disabled:opacity-50"
          >
            Save name
          </button>
        </form>

        <form
          onSubmit={handleAvatarUpload}
          className="space-y-4 rounded-[2rem] border border-slate-800 bg-slate-900/40 p-6 sm:p-8"
        >
          <h2 className="text-xl font-semibold text-white">Avatar</h2>
          <input
            type="file"
            accept="image/*"
            onChange={(event) => setAvatarFile(event.target.files?.[0] || null)}
            className="w-full rounded-xl border border-dashed border-slate-700 bg-slate-950 px-4 py-3 text-slate-200 file:mr-4 file:rounded-full file:border-0 file:bg-cyan-400 file:px-4 file:py-2 file:text-sm file:font-semibold file:text-black"
          />
          <button
            type="submit"
            disabled={saving || !avatarFile}
            className="rounded-full bg-cyan-400 px-5 py-3 text-sm font-semibold text-slate-950 transition hover:bg-cyan-300 disabled:opacity-50"
          >
            Upload avatar
          </button>
        </form>
      </section>

      <form
        onSubmit={handleSaveCv}
        className="space-y-4 rounded-[2rem] border border-slate-800 bg-slate-900/40 p-6 sm:p-8"
      >
        <h2 className="text-xl font-semibold text-white">Saved CV</h2>
        <p className="text-sm text-slate-400">
          Save a CV to your account and reuse it when starting interviews.
        </p>
        <div className="grid gap-5 lg:grid-cols-2">
          <label className="flex flex-col gap-2 text-sm text-slate-300">
            Upload CV (PDF, DOCX, or TXT)
            <input
              type="file"
              accept=".pdf,.doc,.docx,.txt,.md,application/pdf,text/plain"
              onChange={(event) => setCvFile(event.target.files?.[0] || null)}
              className="rounded-xl border border-dashed border-slate-700 bg-slate-950 px-4 py-3 text-slate-200 file:mr-4 file:rounded-full file:border-0 file:bg-cyan-400 file:px-4 file:py-2 file:text-sm file:font-semibold file:text-black"
            />
          </label>
          <label className="flex flex-col gap-2 text-sm text-slate-300">
            Or paste CV text
            <textarea
              value={cvText}
              onChange={(event) => setCvText(event.target.value)}
              rows={5}
              className="resize-y rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-slate-100 outline-none focus:border-cyan-400"
            />
          </label>
        </div>
        <button
          type="submit"
          disabled={saving}
          className="rounded-full bg-cyan-400 px-5 py-3 text-sm font-semibold text-slate-950 transition hover:bg-cyan-300 disabled:opacity-50"
        >
          Save CV to account
        </button>
      </form>

      <section className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-[2rem] border border-slate-800 bg-slate-900/40 p-6 sm:p-8">
          <div className="mb-4 flex items-center justify-between gap-3">
            <h2 className="text-xl font-semibold text-white">Interview results</h2>
            <Link to="/history" className="text-sm text-cyan-300 hover:text-cyan-200">
              View all
            </Link>
          </div>
          <div className="space-y-3">
            {interviews.length === 0 && (
              <p className="text-sm text-slate-400">No interviews yet.</p>
            )}
            {interviews.slice(0, 8).map((session) => (
              <Link
                key={session._id}
                to={session.status === 'completed' ? `/result/${session._id}` : `/interview/${session._id}`}
                className="block rounded-2xl border border-slate-800 bg-slate-950/70 p-4 transition hover:border-cyan-400/40"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="font-medium text-slate-100">{session.job_title}</p>
                    <p className="mt-1 text-xs text-slate-500">
                      {session.profession} · {session.difficulty} · {formatDate(session.created_at)}
                    </p>
                  </div>
                  <span className="text-sm font-semibold text-emerald-300">
                    {session.overall_score || 0}/10
                  </span>
                </div>
                {session.summary && (
                  <p className="mt-2 line-clamp-2 text-sm text-slate-400">{session.summary}</p>
                )}
              </Link>
            ))}
          </div>
        </div>

        <div className="rounded-[2rem] border border-slate-800 bg-slate-900/40 p-6 sm:p-8">
          <div className="mb-4 flex items-center justify-between gap-3">
            <h2 className="text-xl font-semibold text-white">Quiz results</h2>
            <Link to="/question-bank" className="text-sm text-cyan-300 hover:text-cyan-200">
              Take a quiz
            </Link>
          </div>
          <div className="space-y-3">
            {quizzes.length === 0 && <p className="text-sm text-slate-400">No quiz attempts yet.</p>}
            {quizzes.slice(0, 8).map((quiz) => (
              <div
                key={quiz._id}
                className="rounded-2xl border border-slate-800 bg-slate-950/70 p-4"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="font-medium text-slate-100">{quiz.profession} quiz</p>
                    <p className="mt-1 text-xs text-slate-500">{formatDate(quiz.created_at)}</p>
                  </div>
                  <span className="text-sm font-semibold text-cyan-300">{quiz.score}%</span>
                </div>
                <p className="mt-2 text-sm text-slate-400">
                  {quiz.correct_count}/{quiz.total_questions} correct
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
