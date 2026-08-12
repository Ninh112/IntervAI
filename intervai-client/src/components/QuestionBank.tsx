import { Link, useSearchParams } from 'react-router-dom';
import { useEffect, useMemo, useState } from 'react';
import axios from 'axios';
import { authHeaders } from '../auth/storage';

const BACKEND_URL = (import.meta as any).env?.VITE_API_URL || 'http://localhost:5000';

type BankQuestion = {
  _id: string;
  profession: string;
  category: string;
  question: string;
  detailed_answer: string;
  multiple_choice_options: { label: string; text: string }[];
};

type QuizQuestion = {
  _id: string;
  profession: string;
  category: string;
  question: string;
  multiple_choice_options: { label: string; text: string }[];
};

const DEFAULT_PROFESSIONS = [
  'IT',
  'Marketing',
  'HR',
  'Finance',
  'Business Analysis',
  'Product Management',
  'Sales',
  'Data Science',
];

export default function QuestionBank() {
  const [searchParams, setSearchParams] = useSearchParams();
  const professionFromUrl = searchParams.get('profession') || 'IT';

  const [categories, setCategories] = useState<string[]>([]);
  const [selectedProfession, setSelectedProfession] = useState(professionFromUrl);
  const [learningQuestions, setLearningQuestions] = useState<BankQuestion[]>([]);
  const [quizQuestions, setQuizQuestions] = useState<QuizQuestion[]>([]);
  const [quizIndex, setQuizIndex] = useState(0);
  const [selectedAnswers, setSelectedAnswers] = useState<Record<string, string>>({});
  const [quizScore, setQuizScore] = useState<number | null>(null);
  const [quizResults, setQuizResults] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [activeQuestionId, setActiveQuestionId] = useState<string | null>(null);
  const [mode, setMode] = useState<'learning' | 'quiz'>('learning');
  const [error, setError] = useState<string | null>(null);
  const [learningSearch, setLearningSearch] = useState('');
  const [learningCategory, setLearningCategory] = useState('All');

  const answeredCount = Object.keys(selectedAnswers).length;
  const currentQuizQuestion = quizQuestions[quizIndex] ?? null;
  const canGoPrev = quizIndex > 0;
  const canGoNext = quizIndex < quizQuestions.length - 1;

  const professionOptions = useMemo(
    () => (categories.length ? categories : DEFAULT_PROFESSIONS),
    [categories]
  );

  const learningCategories = useMemo(() => {
    const unique = Array.from(
      new Set(learningQuestions.map((item) => item.category).filter(Boolean))
    ).sort((a, b) => a.localeCompare(b));
    return ['All', ...unique];
  }, [learningQuestions]);

  const hasLearningFilter =
    learningSearch.trim().length > 0 || (learningCategory && learningCategory !== 'All');

  const filteredLearningQuestions = useMemo(() => {
    const query = learningSearch.trim().toLowerCase();
    return learningQuestions.filter((item) => {
      const matchesCategory =
        learningCategory === 'All' ||
        item.category.toLowerCase() === learningCategory.toLowerCase();
      if (!matchesCategory) return false;
      if (!query) return true;

      const haystack = [
        item.question,
        item.detailed_answer,
        item.category,
        ...(item.multiple_choice_options || []).map((option) => option.text),
      ]
        .join(' ')
        .toLowerCase();

      return haystack.includes(query);
    });
  }, [learningQuestions, learningSearch, learningCategory]);

  const visibleLearningQuestions = useMemo(() => {
    if (hasLearningFilter) return filteredLearningQuestions;
    return filteredLearningQuestions.slice(0, 5);
  }, [filteredLearningQuestions, hasLearningFilter]);

  useEffect(() => {
    const next = searchParams.get('profession');
    if (next && next !== selectedProfession) {
      setSelectedProfession(next);
      setMode('learning');
    }
  }, [searchParams]);

  useEffect(() => {
    const loadCategories = async () => {
      try {
        setIsLoading(true);
        const response = await axios.get(`${BACKEND_URL}/api/question-bank/categories`);
        setCategories(response.data.data || []);
      } catch (err) {
        console.error(err);
        setError('Unable to load categories.');
      } finally {
        setIsLoading(false);
      }
    };

    loadCategories();
  }, []);

  useEffect(() => {
    if (mode === 'learning') {
      fetchLearningQuestions();
    }
  }, [selectedProfession, mode]);

  const updateProfession = (profession: string) => {
    setSelectedProfession(profession);
    setSearchParams({ profession });
    setMode('learning');
    setLearningSearch('');
    setLearningCategory('All');
    setQuizQuestions([]);
    setQuizIndex(0);
    setQuizScore(null);
    setQuizResults([]);
    setSelectedAnswers({});
    setActiveQuestionId(null);
  };

  const fetchLearningQuestions = async () => {
    try {
      setIsLoading(true);
      setError(null);
      const response = await axios.get(
        `${BACKEND_URL}/api/question-bank/learning/${encodeURIComponent(selectedProfession)}`
      );
      setLearningQuestions(response.data.data || []);
      setLearningSearch('');
      setLearningCategory('All');
      setActiveQuestionId(null);
      setQuizQuestions([]);
      setQuizIndex(0);
      setQuizScore(null);
      setQuizResults([]);
      setSelectedAnswers({});
    } catch (err) {
      console.error(err);
      setError('Unable to load learning questions.');
    } finally {
      setIsLoading(false);
    }
  };

  const startQuiz = async () => {
    try {
      setIsLoading(true);
      setError(null);
      const response = await axios.get(
        `${BACKEND_URL}/api/question-bank/quiz/${encodeURIComponent(selectedProfession)}?count=15`
      );
      setQuizQuestions(response.data.data || []);
      setQuizIndex(0);
      setSelectedAnswers({});
      setQuizScore(null);
      setQuizResults([]);
      setMode('quiz');
    } catch (err) {
      console.error(err);
      setError('Unable to start quiz.');
    } finally {
      setIsLoading(false);
    }
  };

  const goToQuizQuestion = (index: number) => {
    if (!quizQuestions.length) return;
    setQuizIndex(Math.max(0, Math.min(index, quizQuestions.length - 1)));
  };

  const goPrevQuestion = () => {
    if (canGoPrev) setQuizIndex((current) => current - 1);
  };

  const goNextQuestion = () => {
    if (canGoNext) setQuizIndex((current) => current + 1);
  };

  useEffect(() => {
    if (mode !== 'quiz' || !quizQuestions.length || quizScore !== null) return;

    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)) return;

      if (event.key === 'ArrowLeft') {
        event.preventDefault();
        setQuizIndex((current) => Math.max(0, current - 1));
      } else if (event.key === 'ArrowRight') {
        event.preventDefault();
        setQuizIndex((current) => Math.min(quizQuestions.length - 1, current + 1));
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mode, quizQuestions.length, quizScore]);

  const handleAnswerSelect = (questionId: string, optionLabel: string) => {
    setSelectedAnswers((current) => ({ ...current, [questionId]: optionLabel }));
  };

  const submitQuiz = async () => {
    try {
      setIsLoading(true);
      setError(null);
      const answerPayload = quizQuestions.map((question) => ({
        questionId: question._id,
        selectedLabel: selectedAnswers[question._id] || '',
      }));

      const response = await axios.post(
        `${BACKEND_URL}/api/question-bank/quiz/score`,
        {
          answers: answerPayload,
          profession: selectedProfession,
        },
        { headers: authHeaders() }
      );
      setQuizScore(response.data.data.score);
      setQuizResults(response.data.data.results || []);
    } catch (err) {
      console.error(err);
      setError('Unable to score quiz.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex w-full flex-col gap-8 lg:gap-10">
      <div className="flex w-full flex-col gap-6 rounded-[2rem] border border-slate-800 bg-slate-900/40 p-8 sm:p-10 lg:flex-row lg:items-center lg:justify-between lg:p-12">
        <div className="max-w-3xl space-y-3 text-left">
          <p className="text-xs font-semibold uppercase tracking-widest text-cyan-400">Question Bank</p>
          <h1 className="text-3xl font-bold text-white sm:text-4xl lg:text-5xl">
            Study, quiz, and sharpen your answers.
          </h1>
          <p className="text-base leading-relaxed text-slate-400 sm:text-lg">
            Select a profession to explore curated interview questions, reveal detailed answers, or
            complete a 15-question multiple-choice quiz.
          </p>
        </div>
        <div className="grid shrink-0 gap-3 sm:grid-cols-2">
          <button
            type="button"
            onClick={() => setMode('learning')}
            className={`rounded-full border px-5 py-3 text-sm font-semibold transition ${
              mode === 'learning'
                ? 'border-cyan-400 bg-cyan-400 text-black'
                : 'border-slate-700 bg-slate-900 text-slate-200 hover:border-cyan-400/50'
            }`}
          >
            Learning Mode
          </button>
          <button
            type="button"
            onClick={startQuiz}
            className="rounded-full border border-cyan-500/40 bg-cyan-500/10 px-5 py-3 text-sm font-semibold text-cyan-200 transition hover:bg-cyan-500/20"
          >
            Take a 15-Question Quiz
          </button>
        </div>
      </div>

      <div className="grid w-full gap-4 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-7">
        {professionOptions.map((profession) => (
          <button
            key={profession}
            type="button"
            onClick={() => updateProfession(profession)}
            className={`rounded-2xl border px-4 py-5 text-center transition ${
              selectedProfession.toLowerCase() === profession.toLowerCase()
                ? 'border-cyan-400/50 bg-cyan-500/10 text-cyan-100 shadow-[0_0_15px_rgba(34,211,238,0.12)]'
                : 'border-slate-800 bg-slate-950/60 text-slate-300 hover:border-slate-700'
            }`}
          >
            <p className="text-[11px] font-medium uppercase tracking-widest">{profession}</p>
          </button>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-[0.4fr_0.6fr]">
        <div className="rounded-[2rem] border border-slate-800 bg-slate-900/40 p-6 sm:p-8">
          <label className="block text-sm text-slate-400">Select profession</label>
          <select
            value={selectedProfession}
            onChange={(event) => updateProfession(event.target.value)}
            className="mt-3 w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-slate-100 outline-none transition focus:border-cyan-400"
          >
            {professionOptions.map((profession) => (
              <option key={profession} value={profession}>
                {profession}
              </option>
            ))}
          </select>
          <p className="mt-4 text-sm text-slate-400">
            Mode:{' '}
            <span className="font-semibold text-slate-200">
              {mode === 'learning' ? 'Learning' : 'Quiz'}
            </span>
          </p>
          <p className="mt-2 text-sm text-slate-400">
            Loaded:{' '}
            <span className="font-semibold text-slate-200">
              {mode === 'learning'
                ? hasLearningFilter
                  ? `${filteredLearningQuestions.length} matches`
                  : `${Math.min(5, learningQuestions.length)} examples · ${learningQuestions.length} total`
                : `${quizQuestions.length} questions`}
            </span>
          </p>
          {isLoading && <p className="mt-3 text-sm text-cyan-300">Loading content...</p>}
          {error && <p className="mt-3 text-sm text-rose-300">{error}</p>}
          <Link
            to="/interview"
            className="mt-6 inline-flex rounded-full border border-slate-700 bg-slate-950 px-4 py-2 text-sm text-slate-200 transition hover:border-cyan-400/40"
          >
            Practice in Interview Room
          </Link>
        </div>

        <div className="rounded-[2rem] border border-slate-800 bg-slate-900/40 p-6 sm:p-8">
          <h2 className="text-lg font-semibold text-white">Current path</h2>
          <p className="mt-3 text-sm leading-relaxed text-slate-400">
            Search the {selectedProfession} bank for any topic, filter by category, or take a
            multiple-choice quiz.
          </p>
          <div className="mt-4 flex flex-wrap gap-3">
            <span className="rounded-full border border-slate-700 bg-slate-950 px-4 py-2 text-sm text-slate-200">
              {quizQuestions.length ? 'Quiz active' : 'Learning mode'}
            </span>
            <span className="rounded-full border border-slate-700 bg-slate-950 px-4 py-2 text-sm text-slate-200">
              {hasLearningFilter
                ? `${filteredLearningQuestions.length} matches`
                : `${learningQuestions.length} study items`}
            </span>
          </div>
        </div>
      </div>

      {mode === 'learning' && (
        <div className="space-y-4">
          <div className="rounded-[2rem] border border-slate-800 bg-slate-900/40 p-6 sm:p-8">
            <div className="flex flex-col gap-4 lg:flex-row lg:items-end">
              <div className="flex-1">
                <label htmlFor="learning-search" className="block text-sm text-slate-400">
                  Search what you want to learn
                </label>
                <input
                  id="learning-search"
                  type="search"
                  value={learningSearch}
                  onChange={(event) => setLearningSearch(event.target.value)}
                  placeholder="e.g. system design, negotiation, SQL joins, brand positioning..."
                  className="mt-3 w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-slate-100 outline-none transition placeholder:text-slate-500 focus:border-cyan-400"
                />
              </div>
              <div className="w-full lg:w-56">
                <label htmlFor="learning-category" className="block text-sm text-slate-400">
                  Category
                </label>
                <select
                  id="learning-category"
                  value={learningCategory}
                  onChange={(event) => setLearningCategory(event.target.value)}
                  className="mt-3 w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-slate-100 outline-none transition focus:border-cyan-400"
                >
                  {learningCategories.map((category) => (
                    <option key={category} value={category}>
                      {category}
                    </option>
                  ))}
                </select>
              </div>
              {hasLearningFilter && (
                <button
                  type="button"
                  onClick={() => {
                    setLearningSearch('');
                    setLearningCategory('All');
                    setActiveQuestionId(null);
                  }}
                  className="rounded-full border border-slate-700 bg-slate-950 px-5 py-3 text-sm font-semibold text-slate-200 transition hover:border-cyan-400/40"
                >
                  Clear
                </button>
              )}
            </div>

            <div className="mt-4 flex flex-wrap gap-2">
              {learningCategories.slice(1, 9).map((category) => (
                <button
                  key={category}
                  type="button"
                  onClick={() =>
                    setLearningCategory((current) => (current === category ? 'All' : category))
                  }
                  className={`rounded-full border px-3 py-1.5 text-xs transition ${
                    learningCategory === category
                      ? 'border-cyan-400/50 bg-cyan-500/15 text-cyan-100'
                      : 'border-slate-700 bg-slate-950 text-slate-400 hover:border-slate-500'
                  }`}
                >
                  {category}
                </button>
              ))}
            </div>

            <p className="mt-4 text-sm text-slate-400">
              {hasLearningFilter
                ? `Showing ${filteredLearningQuestions.length} matching question${
                    filteredLearningQuestions.length === 1 ? '' : 's'
                  } for ${selectedProfession}.`
                : `Showing 5 example questions. Search or filter a category to browse the full ${selectedProfession} bank.`}
            </p>
          </div>

          {learningQuestions.length === 0 && !isLoading && (
            <div className="rounded-[2rem] border border-slate-800 bg-slate-900/40 p-8 text-center text-slate-400">
              No questions found for {selectedProfession}.
            </div>
          )}

          {learningQuestions.length > 0 && visibleLearningQuestions.length === 0 && !isLoading && (
            <div className="rounded-[2rem] border border-slate-800 bg-slate-900/40 p-8 text-center text-slate-400">
              No matches for your search. Try another keyword or category.
            </div>
          )}

          {visibleLearningQuestions.map((item) => (
            <div
              key={item._id}
              className="rounded-[2rem] border border-slate-800 bg-slate-900/40 p-6 sm:p-8"
            >
              <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                <div className="text-left">
                  <p className="text-[11px] uppercase tracking-widest text-slate-500">
                    {item.category}
                  </p>
                  <h3 className="mt-2 text-xl font-semibold text-white">{item.question}</h3>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    setActiveQuestionId(activeQuestionId === item._id ? null : item._id)
                  }
                  className="shrink-0 rounded-full bg-cyan-500/15 px-4 py-2 text-sm text-cyan-200 transition hover:bg-cyan-500/30"
                >
                  {activeQuestionId === item._id ? 'Hide answer' : 'Reveal answer'}
                </button>
              </div>
              {activeQuestionId === item._id && (
                <div className="mt-5 rounded-2xl border border-slate-800 bg-slate-950/70 p-5 text-left text-slate-300">
                  <p className="leading-relaxed">{item.detailed_answer}</p>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {mode === 'quiz' && (
        <div className="space-y-6">
          {quizQuestions.length === 0 || !currentQuizQuestion ? (
            <div className="rounded-[2rem] border border-slate-800 bg-slate-900/40 p-8 text-center text-slate-400">
              <p className="text-lg font-semibold text-white">Ready for a targeted quiz?</p>
              <p className="mt-2 text-sm">Click &quot;Take a 15-Question Quiz&quot; to begin.</p>
            </div>
          ) : (
            <div className="space-y-5">
              <div className="rounded-[2rem] border border-slate-800 bg-slate-900/40 p-6 sm:p-8">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <p className="text-[11px] uppercase tracking-widest text-slate-500">
                      Question {quizIndex + 1} of {quizQuestions.length}
                    </p>
                    <p className="mt-1 text-sm text-slate-400">
                      {answeredCount} answered · use ← → keys or arrows to switch
                    </p>
                  </div>
                  <span className="w-fit rounded-full bg-slate-950 px-3 py-1 text-xs text-slate-400">
                    {currentQuizQuestion.category}
                  </span>
                </div>

                <div className="mt-5 flex flex-wrap gap-2">
                  {quizQuestions.map((question, index) => {
                    const isCurrent = index === quizIndex;
                    const isAnswered = Boolean(selectedAnswers[question._id]);
                    return (
                      <button
                        key={question._id}
                        type="button"
                        onClick={() => goToQuizQuestion(index)}
                        aria-label={`Go to question ${index + 1}`}
                        className={`h-2.5 w-2.5 rounded-full transition ${
                          isCurrent
                            ? 'bg-cyan-400 scale-125'
                            : isAnswered
                              ? 'bg-emerald-400/80'
                              : 'bg-slate-700 hover:bg-slate-500'
                        }`}
                      />
                    );
                  })}
                </div>

                <h3 className="mt-6 text-left text-xl font-semibold text-white sm:text-2xl">
                  {currentQuizQuestion.question}
                </h3>

                <div className="mt-6 grid gap-3 sm:grid-cols-2">
                  {currentQuizQuestion.multiple_choice_options.map((option) => (
                    <button
                      key={option.label}
                      type="button"
                      onClick={() => handleAnswerSelect(currentQuizQuestion._id, option.label)}
                      className={`rounded-2xl border px-4 py-4 text-left transition ${
                        selectedAnswers[currentQuizQuestion._id] === option.label
                          ? 'border-cyan-400 bg-cyan-500/15 text-cyan-100'
                          : 'border-slate-700 bg-slate-950 text-slate-200 hover:border-cyan-400/30'
                      }`}
                    >
                      <div className="flex items-start gap-3">
                        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-slate-800 text-sm font-semibold text-slate-200">
                          {option.label}
                        </div>
                        <p>{option.text}</p>
                      </div>
                    </button>
                  ))}
                </div>

                <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <button
                    type="button"
                    onClick={goPrevQuestion}
                    disabled={!canGoPrev}
                    className="rounded-full border border-slate-700 bg-slate-950 px-5 py-3 text-sm font-semibold text-slate-200 transition hover:border-cyan-400/40 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    ← Previous
                  </button>
                  <div className="flex flex-col gap-3 sm:flex-row">
                    {canGoNext ? (
                      <button
                        type="button"
                        onClick={goNextQuestion}
                        className="rounded-full border border-cyan-500/40 bg-cyan-500/10 px-5 py-3 text-sm font-semibold text-cyan-100 transition hover:bg-cyan-500/20"
                      >
                        Next →
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={submitQuiz}
                        disabled={answeredCount < quizQuestions.length || isLoading}
                        className="rounded-full bg-emerald-400 px-6 py-3 text-sm font-semibold text-slate-950 transition hover:bg-emerald-300 disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        Submit Quiz
                      </button>
                    )}
                  </div>
                </div>
              </div>

              {answeredCount === quizQuestions.length && quizScore === null && canGoNext && (
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={submitQuiz}
                    disabled={isLoading}
                    className="rounded-full bg-emerald-400 px-6 py-3 text-sm font-semibold text-slate-950 transition hover:bg-emerald-300 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    Submit Quiz
                  </button>
                </div>
              )}

              {quizScore !== null && (
                <div className="rounded-2xl border border-slate-800 bg-slate-950 px-5 py-4 text-slate-100">
                  <p className="text-[11px] uppercase tracking-widest text-slate-500">Score</p>
                  <p className="mt-2 text-3xl font-semibold text-emerald-300">{quizScore}%</p>
                  <p className="mt-1 text-sm text-slate-400">
                    You answered {quizResults.filter((item) => item.correct).length} of{' '}
                    {quizResults.length} correctly.
                  </p>
                </div>
              )}

              {quizScore !== null && (
                <div className="rounded-[2rem] border border-slate-800 bg-slate-900/40 p-6 text-slate-100 sm:p-8">
                  <h3 className="text-lg font-semibold text-white">Quiz review</h3>
                  <div className="mt-4 space-y-3">
                    {quizResults.map((result) => {
                      const matched = quizQuestions.find((q) => q._id === result.questionId);
                      return (
                        <div
                          key={result.questionId}
                          className={`rounded-2xl border p-4 ${
                            result.correct
                              ? 'border-emerald-500/40 bg-emerald-500/5'
                              : 'border-rose-500/30 bg-rose-500/5'
                          }`}
                        >
                          <p className="text-sm text-slate-200">
                            {matched?.question || `Question ID ${result.questionId}`}
                          </p>
                          <p className="mt-2 text-sm">
                            Selected:{' '}
                            <span className="font-semibold">{result.selectedLabel || 'None'}</span>
                          </p>
                          <p className="mt-1 text-sm">
                            Correct: <span className="font-semibold">{result.correctLabel}</span>
                          </p>
                          <p className="mt-2 text-sm text-slate-400">
                            {result.correct ? 'Correct answer' : 'Incorrect answer'}
                          </p>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
