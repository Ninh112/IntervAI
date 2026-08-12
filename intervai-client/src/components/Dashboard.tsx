import { Link } from 'react-router-dom';

const categories = [
  { label: 'IT', profession: 'IT', title: 'Tech interviews & system design' },
  { label: 'MARKETING', profession: 'Marketing', title: 'Growth, campaigns, and creativity' },
  { label: 'HR', profession: 'HR', title: 'Behavioral questions & hiring best practices' },
  { label: 'FINANCE', profession: 'Finance', title: 'Analysis, strategy, and P&L thinking' },
  {
    label: 'BUSINESS ANALYSIS',
    profession: 'Business Analysis',
    title: 'Requirements, process, and stakeholder alignment',
  },
  {
    label: 'PRODUCT',
    profession: 'Product Management',
    title: 'Prioritization, discovery, and roadmap decisions',
  },
  { label: 'SALES', profession: 'Sales', title: 'Pipeline, negotiation, and consultative selling' },
  {
    label: 'DATA SCIENCE',
    profession: 'Data Science',
    title: 'Statistics, machine learning, and experimentation',
  },
];

export default function Dashboard() {
  return (
    <div className="w-full rounded-[2rem] border border-slate-800 bg-[#0A0F1C] p-8 sm:p-10 lg:p-14 xl:p-16">
      <section className="grid w-full gap-12 lg:grid-cols-2 lg:items-center lg:gap-16 xl:gap-20">
        <div className="space-y-6 text-left lg:space-y-8">
          <p className="text-xs font-semibold uppercase tracking-widest text-cyan-400">INTERVAI</p>
          <h1 className="max-w-2xl text-4xl font-bold leading-[1.1] text-white sm:text-5xl lg:text-6xl xl:text-7xl">
            Interview prep for the modern job seeker.
          </h1>
          <p className="max-w-2xl text-base leading-relaxed text-slate-400 sm:text-lg lg:text-xl">
            Practice interviews, study professional question banks, and get instant AI evaluation
            after every session. Choose a lane, launch a mock interview, or take a career-focused
            quiz.
          </p>
        </div>

        <div className="grid w-full gap-5 sm:grid-cols-2 lg:gap-6">
          <Link
            to="/interview"
            className="group rounded-2xl border border-slate-700/80 bg-slate-900/80 p-7 text-left transition-all duration-200 shadow-[0_0_15px_rgba(34,211,238,0.1)] hover:border-cyan-400/30 hover:shadow-[0_0_25px_rgba(34,211,238,0.15)] sm:p-8"
          >
            <p className="text-[11px] font-semibold uppercase tracking-widest text-cyan-400">
              LIVE INTERVIEW
            </p>
            <h2 className="mt-4 text-2xl font-bold text-white sm:text-3xl">Launch Session</h2>
            <p className="mt-3 text-sm leading-relaxed text-slate-400 sm:text-base">
              Practice with voice-enabled AI interviewing in real time.
            </p>
          </Link>

          <Link
            to="/history"
            className="group rounded-2xl border border-slate-700/80 bg-slate-900/80 p-7 text-left transition-all duration-200 shadow-[0_0_15px_rgba(34,211,238,0.1)] hover:border-cyan-400/30 hover:shadow-[0_0_25px_rgba(34,211,238,0.15)] sm:p-8"
          >
            <p className="text-[11px] font-semibold uppercase tracking-widest text-cyan-400">
              PAST RESULTS
            </p>
            <h2 className="mt-4 text-2xl font-bold text-white sm:text-3xl">Interview History</h2>
            <p className="mt-3 text-sm leading-relaxed text-slate-400 sm:text-base">
              Review scores, summaries, and full evaluations from prior sessions.
            </p>
          </Link>

          <Link
            to="/question-bank"
            className="group rounded-2xl border border-slate-700/80 bg-slate-900/80 p-7 text-left transition-all duration-200 shadow-[0_0_15px_rgba(34,211,238,0.1)] hover:border-cyan-400/30 hover:shadow-[0_0_25px_rgba(34,211,238,0.15)] sm:col-span-2 sm:p-8 lg:col-span-2"
          >
            <p className="text-[11px] font-semibold uppercase tracking-widest text-cyan-400">
              STUDY &amp; QUIZ
            </p>
            <h2 className="mt-4 text-2xl font-bold text-white sm:text-3xl">Question Bank</h2>
            <p className="mt-3 text-sm leading-relaxed text-slate-400 sm:text-base">
              Review industry-specific questions and take a 15-question quiz.
            </p>
          </Link>
        </div>
      </section>

      <section className="mt-14 grid w-full gap-5 sm:grid-cols-2 lg:mt-20 lg:grid-cols-3 xl:grid-cols-4 lg:gap-6">
        {categories.map((cat) => (
          <Link
            key={cat.label}
            to={`/question-bank?profession=${encodeURIComponent(cat.profession)}`}
            className="rounded-2xl border border-slate-800 bg-slate-950/60 px-6 py-10 text-center transition-all duration-200 hover:border-cyan-400/30 hover:shadow-[0_0_12px_rgba(34,211,238,0.1)]"
          >
            <p className="text-[11px] font-medium uppercase tracking-widest text-slate-500">
              {cat.label}
            </p>
            <p className="mt-4 text-lg font-bold leading-snug text-white sm:text-xl">{cat.title}</p>
          </Link>
        ))}
      </section>
    </div>
  );
}
