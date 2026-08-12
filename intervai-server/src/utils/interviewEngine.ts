import { AI_CHAT_MODEL, openai } from '../config/openai.js';
import QuestionBank from '../models/QuestionBank.model.js';

const MODEL = AI_CHAT_MODEL;

export type InterviewDifficulty = 'Junior' | 'Mid' | 'Senior';

export type InterviewContext = {
  profession: string;
  jobTitle: string;
  jobDescription: string;
  difficulty: string;
  cvText: string;
  questionPrompts: string[];
  candidateProfile?: string | undefined;
  interviewStrategy?: string | undefined;
};

const isQuotaError = (error: unknown) => {
  const err = error as { status?: number; code?: string | number };
  return (
    err?.status === 429 ||
    err?.status === 402 ||
    err?.code === 'insufficient_quota' ||
    err?.code === 'credit_balance_exhausted' ||
    err?.code === 402
  );
};

const professionFilter = (profession: string) => ({
  profession: { $regex: `^${profession.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, $options: 'i' },
});

const normalizeDifficulty = (raw: string): InterviewDifficulty => {
  const value = String(raw || 'Mid').trim().toLowerCase();
  if (value.startsWith('jun') || value === 'easy' || value === 'entry') return 'Junior';
  if (value.startsWith('sen') || value === 'hard' || value === 'lead') return 'Senior';
  return 'Mid';
};

const HARD_CATEGORY_HINTS = [
  'system design',
  'architecture',
  'strategy',
  'valuation',
  'negotiation',
  'mlops',
  'deep learning',
  'corporate finance',
  'risk',
  'roadmapping',
  'experimentation',
  'controls',
  'workforce planning',
];

const HARD_TEXT_HINTS = [
  'trade-off',
  'tradeoff',
  'architecture',
  'distributed',
  'scale',
  'scalability',
  'latency',
  'throughput',
  'consensus',
  'cap theorem',
  'idempoten',
  'circuit break',
  'shard',
  'replication',
  'causal',
  'confound',
  'calibration',
  'regularization',
  'feature store',
  'production',
  'enterprise',
  'stakeholder',
  'executive',
  'npv',
  'irr',
  'wacc',
  'forecast',
  'negotiation',
  'batna',
  'meddic',
  'prioritiz',
  'roadmap',
  'go-to-market',
  'unit economics',
  'experiment',
  'guardrail',
  'ambigu',
  'conflict',
  'lead a',
  'mentor',
  'outage',
  'incident',
];

const EASY_TEXT_HINTS = [
  'what is',
  'what are',
  'define',
  'definition',
  'difference between',
  'explain briefly',
  'basic',
  'introduce yourself',
  'tell me about yourself',
  'why are you',
  'what does',
  'when would you use',
  'name one',
  'list',
];

const estimateQuestionLevel = (question: string, category = ''): 1 | 2 | 3 => {
  const text = `${category} ${question}`.toLowerCase();
  let score = 2;

  if (HARD_CATEGORY_HINTS.some((hint) => text.includes(hint))) score += 1;
  if (HARD_TEXT_HINTS.some((hint) => text.includes(hint))) score += 1;
  if (EASY_TEXT_HINTS.some((hint) => text.includes(hint))) score -= 1;
  if (question.length > 140) score += 1;
  if (question.length < 70) score -= 1;
  if ((question.match(/\?/g) || []).length > 1) score += 1;

  if (score <= 1) return 1;
  if (score >= 3) return 3;
  return 2;
};

const shuffle = <T,>(items: T[]): T[] => {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
};

const takeUnique = (pools: string[][], count: number): string[] => {
  const selected: string[] = [];
  const seen = new Set<string>();

  for (const pool of pools) {
    for (const question of pool) {
      if (selected.length >= count) return selected;
      if (seen.has(question)) continue;
      seen.add(question);
      selected.push(question);
    }
  }

  return selected;
};

/**
 * Build an ordered interview set matched to difficulty:
 * Junior → easier first, mostly fundamentals
 * Mid → balanced progression easy → mid → stretch
 * Senior → harder themes earlier, fewer basics
 */
export const arrangeQuestionsForDifficulty = (
  questions: Array<{ question: string; category?: string }>,
  difficultyInput: string,
  count = 12
): string[] => {
  const difficulty = normalizeDifficulty(difficultyInput);
  const buckets: Record<1 | 2 | 3, string[]> = { 1: [], 2: [], 3: [] };

  for (const item of questions) {
    if (!item.question) continue;
    const level = estimateQuestionLevel(item.question, item.category || '');
    buckets[level].push(item.question);
  }

  buckets[1] = shuffle(buckets[1]);
  buckets[2] = shuffle(buckets[2]);
  buckets[3] = shuffle(buckets[3]);

  const mix =
    difficulty === 'Junior'
      ? [
          buckets[1].slice(0, Math.ceil(count * 0.55)),
          buckets[2].slice(0, Math.ceil(count * 0.35)),
          buckets[3].slice(0, Math.ceil(count * 0.15)),
        ]
      : difficulty === 'Senior'
        ? [
            buckets[3].slice(0, Math.ceil(count * 0.55)),
            buckets[2].slice(0, Math.ceil(count * 0.35)),
            buckets[1].slice(0, Math.ceil(count * 0.15)),
          ]
        : [
            buckets[2].slice(0, Math.ceil(count * 0.5)),
            buckets[1].slice(0, Math.ceil(count * 0.25)),
            buckets[3].slice(0, Math.ceil(count * 0.3)),
          ];

  const leftovers =
    difficulty === 'Junior'
      ? [buckets[1], buckets[2], buckets[3]]
      : difficulty === 'Senior'
        ? [buckets[3], buckets[2], buckets[1]]
        : [buckets[2], buckets[1], buckets[3]];

  const selected = takeUnique([...mix, ...leftovers], count);

  return selected.sort((a, b) => {
    const levelA = estimateQuestionLevel(a);
    const levelB = estimateQuestionLevel(b);
    if (difficulty === 'Senior') {
      const rank = (level: 1 | 2 | 3) => (level === 2 ? 0 : level === 3 ? 1 : 2);
      return rank(levelA) - rank(levelB);
    }
    return levelA - levelB;
  });
};

export const loadProfessionQuestions = async (
  profession: string,
  count = 12,
  difficulty = 'Mid'
): Promise<string[]> => {
  const poolSize = Math.max(count * 6, 60);
  const sampled = await QuestionBank.aggregate([
    { $match: professionFilter(profession) },
    { $sample: { size: poolSize } },
    { $project: { question: 1, category: 1 } },
  ]);

  const arranged = arrangeQuestionsForDifficulty(
    sampled as Array<{ question: string; category?: string }>,
    difficulty,
    count
  );

  if (arranged.length) {
    return arranged;
  }

  return [
    `Tell me about your background and why you are pursuing this ${profession} role.`,
    'Walk me through a recent project you are proud of and your specific contribution.',
    'Describe a difficult stakeholder or teammate situation and how you handled it.',
    'How do you prioritize work when everything feels urgent?',
    'What is a skill you are actively improving, and how are you practicing it?',
  ];
};

const difficultyInterviewGuidance = (difficultyInput: string) => {
  const difficulty = normalizeDifficulty(difficultyInput);
  if (difficulty === 'Junior') {
    return 'Target Junior level: start with fundamentals and clarity, then gradually introduce applied scenarios. Avoid expert-system depth unless the candidate is clearly ready.';
  }
  if (difficulty === 'Senior') {
    return 'Target Senior level: emphasize trade-offs, ownership, systems thinking, ambiguity, and leadership impact. Keep basics brief and push for depth, judgment, and measurable outcomes.';
  }
  return 'Target Mid level: balance applied skills and reasoning. Start approachable, then increase depth on prioritization, trade-offs, and role-specific execution.';
};

const askOpenAiJson = async (system: string, user: string) => {
  const response = await openai.chat.completions.create({
    model: MODEL,
    messages: [
      { role: 'system', content: system },
      { role: 'user', content: user },
    ],
    temperature: 0.7,
    max_tokens: 700,
    response_format: { type: 'json_object' },
  });

  const content = response.choices?.[0]?.message?.content;
  if (!content) {
    throw new Error('OpenAI returned an empty response.');
  }

  return typeof content === 'string' ? JSON.parse(content) : content;
};

const toEvaluationText = (value: unknown, fallback: string) => {
  if (Array.isArray(value)) {
    const joined = value.map((item) => String(item || '').trim()).filter(Boolean).join('\n');
    return joined || fallback;
  }
  if (typeof value === 'string') {
    const trimmed = value.trim();
    return trimmed || fallback;
  }
  if (value == null) {
    return fallback;
  }
  return String(value);
};

export const generateOpening = async (ctx: InterviewContext) => {
  const bankPreview = ctx.questionPrompts.slice(0, 8).map((q, i) => `${i + 1}. ${q}`).join('\n');
  const difficultyGuide = difficultyInterviewGuidance(ctx.difficulty);

  try {
    const parsed = await askOpenAiJson(
      'You are an expert interviewer. Analyze the candidate CV, job description, and profession question bank, then open a realistic mock interview. Return JSON only.',
      `Profession: ${ctx.profession}
Job Title: ${ctx.jobTitle}
Difficulty: ${ctx.difficulty}
Difficulty guidance: ${difficultyGuide}
Job Description:
${ctx.jobDescription}

Candidate CV:
${ctx.cvText || 'No CV text extracted.'}

Profession question bank already ordered for this difficulty (use in order as inspiration; do not dump the list):
${bankPreview}

Return JSON with keys:
- profile: short summary of the candidate from the CV
- strategy: how you will interview this person for this job at the selected difficulty, including how question difficulty will progress
- initial_greeting: a spoken opening that welcomes them and asks the first question at an appropriate difficulty, tailored to their CV and the role`
    );

    return {
      profile: parsed.profile || `Candidate interviewing for ${ctx.jobTitle}.`,
      strategy:
        parsed.strategy ||
        `Focus on ${ctx.profession} skills at ${ctx.difficulty} difficulty, CV evidence, and the job description.`,
      initialGreeting:
        parsed.initial_greeting ||
        `Welcome. I reviewed your CV for the ${ctx.jobTitle} role. ${ctx.questionPrompts[0] || 'Tell me about yourself.'}`,
      usedFallback: false,
    };
  } catch (error) {
    if (!isQuotaError(error)) {
      console.warn('Opening generation fell back after AI error:', error);
    }

    const first = ctx.questionPrompts[0] || 'Tell me about yourself and why this role interests you.';
    return {
      profile: `Candidate applying for ${ctx.jobTitle} in ${ctx.profession}. CV on file: ${ctx.cvText ? 'yes' : 'no'}.`,
      strategy: `Ask ${ctx.profession} interview questions at ${ctx.difficulty} difficulty, grounded in the uploaded CV and job description. ${difficultyGuide}`,
      initialGreeting: `Welcome to your ${ctx.jobTitle} interview. I reviewed your CV and the role. Let's begin. ${first}`,
      usedFallback: true,
    };
  }
};

export const generateNextTurn = async (
  ctx: InterviewContext,
  historyText: string,
  transcript: string,
  turnNumber: number
) => {
  const difficultyGuide = difficultyInterviewGuidance(ctx.difficulty);
  const preferredNext =
    ctx.questionPrompts[turnNumber] || ctx.questionPrompts[ctx.questionPrompts.length - 1];

  try {
    const parsed = await askOpenAiJson(
      `Act as an expert ${ctx.profession} interviewer. Use the job description, candidate CV, and profession question themes. Evaluate the latest answer, then ask the next question. Return JSON only with keys: feedback, score, next_question.`,
      `Job Title: ${ctx.jobTitle}
Profession: ${ctx.profession}
Difficulty: ${ctx.difficulty}
Difficulty guidance: ${difficultyGuide}
Job Description:
${ctx.jobDescription}

Candidate CV:
${(ctx.cvText || 'No CV text.').slice(0, 8000)}

Interview strategy:
${ctx.interviewStrategy || 'Mix role-specific and behavioral questions based on the CV.'}

Ordered profession question themes for this difficulty (prefer progressing through this sequence):
${ctx.questionPrompts.slice(0, 12).map((q, i) => `${i + 1}. ${q}`).join('\n')}

Preferred next theme for this turn:
${preferredNext || 'Ask a fresh follow-up aligned to the selected difficulty.'}

Conversation so far:
${historyText || 'No prior turns.'}

Candidate's latest answer:
${transcript}

Score the answer from 1 to 10 using ${ctx.difficulty}-level expectations. Ask a new question that is not a repeat and matches the selected difficulty progression.`
    );

    return {
      feedback: parsed.feedback || 'Thanks, I noted that answer.',
      score: Number.isFinite(parsed.score) ? Number(parsed.score) : 6,
      nextQuestion:
        parsed.next_question || preferredNext || 'What would you like to improve next in your craft?',
      usedFallback: false,
    };
  } catch (error) {
    if (!isQuotaError(error)) {
      console.warn('Next-turn generation fell back after AI error:', error);
    }

    const wordCount = transcript.trim().split(/\s+/).filter(Boolean).length;
    const score = wordCount > 80 ? 8 : wordCount > 30 ? 7 : wordCount > 8 ? 5 : 3;
    const nextQuestion =
      preferredNext ||
      ctx.questionPrompts[turnNumber % Math.max(ctx.questionPrompts.length, 1)] ||
      'What is one improvement you would make if you joined this team next month?';

    return {
      feedback:
        wordCount < 8
          ? 'That was quite brief. In a live interview, add a specific example, your actions, and the outcome.'
          : 'Solid structure. Next I want more evidence from your CV applied to this role.',
      score,
      nextQuestion,
      usedFallback: true,
    };
  }
};

export const generateEvaluation = async (
  ctx: InterviewContext,
  transcript: string,
  turnCount: number
) => {
  try {
    const parsed = await askOpenAiJson(
      'You are a senior interview evaluator. Review the job, CV, and transcript. Return JSON with keys: strengths, weaknesses, suggestions, overall_score, summary. strengths, weaknesses, suggestions, and summary must be plain strings (use newlines for bullet points, never arrays). overall_score must be a number from 0 to 10.',
      `Profession: ${ctx.profession}
Job Title: ${ctx.jobTitle}
Difficulty: ${ctx.difficulty}
Difficulty guidance: ${difficultyInterviewGuidance(ctx.difficulty)}
Job Description:
${ctx.jobDescription}

Candidate CV:
${(ctx.cvText || 'No CV text.').slice(0, 8000)}

Interview Transcript:
${transcript || 'No transcript available. The candidate ended the interview early.'}

Score the candidate against ${ctx.difficulty}-level expectations for this role.`
    );

    return {
      strengths: toEvaluationText(parsed.strengths, 'No strengths identified.'),
      weaknesses: toEvaluationText(parsed.weaknesses, 'No weaknesses identified.'),
      suggestions: toEvaluationText(parsed.suggestions, 'No suggestions provided.'),
      overall_score: Number.isFinite(Number(parsed.overall_score)) ? Number(parsed.overall_score) : 0,
      summary: toEvaluationText(parsed.summary, ''),
      usedFallback: false,
    };
  } catch (error) {
    if (!isQuotaError(error)) {
      console.warn('Evaluation generation fell back after AI error:', error);
    }

    const overall = Math.min(9, Math.max(4, 4 + Math.min(turnCount, 5)));
    return {
      strengths:
        turnCount > 0
          ? `The candidate completed ${turnCount} interview turn(s) for the ${ctx.jobTitle} role and engaged with ${ctx.profession} topics.`
          : 'The candidate started the session and ended it before answers were recorded.',
      weaknesses:
        turnCount < 3
          ? 'The interview ended early, so there was limited evidence across core competencies from the job description and CV.'
          : 'Some answers could go deeper on quantified impact and role-specific tradeoffs.',
      suggestions:
        'Prepare STAR stories mapped to the job description, rehearse out loud, and connect each answer back to a concrete CV achievement.',
      overall_score: overall,
      summary: `Early-end review for a ${ctx.profession} interview targeting ${ctx.jobTitle} at ${ctx.difficulty} difficulty. ${turnCount} answered turn(s) were available for scoring.`,
      usedFallback: true,
    };
  }
};
