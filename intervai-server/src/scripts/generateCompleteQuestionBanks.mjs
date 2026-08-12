/**
 * Builds eight concrete, validated interview question banks.
 * Existing hand-written questions are retained; generated additions are based on
 * named domain techniques and realistic decisions, not generic interview angles.
 */
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { buildIT, serialize } from './generateQuestionBanks.mjs';

const dataDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../data');
const labels = ['A', 'B', 'C', 'D'];

const banks = [
  {
    profession: 'Marketing', file: 'questionBank.marketing.ts', exportName: 'marketingQuestions',
    categories: [
      ['Strategy', 'launching a product into a crowded market', 'turn customer and competitor evidence into a differentiated market choice', 'qualified pipeline, adoption, and market share', 'substituting competitor imitation for customer validation', ['segmentation', 'ideal customer profile', 'jobs-to-be-done', 'positioning statement', 'value proposition', 'go-to-market motion', 'market sizing', 'competitive moat', 'portfolio strategy', 'category creation']],
      ['Campaigns', 'coordinating a product launch across paid, owned, and earned channels', 'align audience, message, offer, channel role, timing, and ownership', 'incremental conversions, reach, frequency, and campaign ROI', 'crediting every observed conversion to the campaign', ['campaign brief', 'control group', 'media plan', 'creative testing matrix', 'reach and frequency', 'incrementality test', 'cross-channel sequencing', 'campaign pacing', 'brand lift study', 'post-campaign analysis']],
      ['Analytics', 'explaining why reported conversions increased while revenue stayed flat', 'define metrics consistently and separate causal lift from attribution', 'CAC, LTV, conversion rate, and incremental revenue', 'optimizing a proxy metric that is disconnected from profit', ['attribution window', 'last-click attribution', 'multi-touch attribution', 'marketing mix modeling', 'cohort analysis', 'funnel analysis', 'customer lifetime value', 'customer acquisition cost', 'incremental lift', 'dashboard reconciliation']],
      ['Content', 'building demand among buyers with a six-month evaluation cycle', 'map useful evidence to audience problems and buying-stage intent', 'engaged reach, assisted conversion, and content-sourced pipeline', 'publishing high volume without a distribution plan', ['content pillar', 'editorial calendar', 'thought leadership', 'case study', 'content gap analysis', 'topic cluster', 'content repurposing', 'gated asset', 'sales enablement content', 'content decay audit']],
      ['Digital', 'reducing acquisition cost without sacrificing lead quality', 'match channel economics, landing experience, and creative to user intent', 'cost per incremental acquisition, quality rate, and payback', 'scaling spend before unit economics are stable', ['paid search match type', 'negative keywords', 'landing-page relevance', 'quality score', 'retargeting window', 'lookalike audience', 'conversion API', 'bid strategy', 'creative fatigue', 'media saturation']],
      ['Brand', 'measuring a brand investment whose revenue effect is delayed', 'build consistent, distinctive memory structures and measure leading indicators', 'awareness, consideration, preference, and pricing power', 'changing the core position after every short-term fluctuation', ['brand salience', 'distinctive brand assets', 'share of voice', 'mental availability', 'brand architecture', 'brand tracking', 'message consistency', 'reputation management', 'brand extension', 'price premium']],
      ['SEO', 'recovering organic traffic after a search algorithm update', 'satisfy search intent with technically accessible and authoritative content', 'non-brand organic conversions, rankings, and qualified traffic', 'chasing traffic with irrelevant or manipulative pages', ['search intent', 'technical crawlability', 'canonical tag', 'internal linking', 'backlink quality', 'structured data', 'Core Web Vitals', 'keyword cannibalization', 'content pruning', 'SERP feature analysis']],
      ['Lifecycle', 'improving activation and retention after a free-trial signup', 'use consented behavioral signals to deliver timely, relevant journeys', 'activation, retention, expansion, and unsubscribe rate', 'increasing message volume without frequency or consent controls', ['welcome journey', 'behavioral trigger', 'lead scoring', 'churn signal', 'win-back campaign', 'customer health score', 'frequency cap', 'preference center', 'renewal nurture', 'next-best action']],
      ['Research', 'deciding why prospects choose a competitor despite stronger features', 'combine unbiased qualitative discovery with behavioral and survey evidence', 'decision confidence, sample quality, and validated needs', 'leading participants toward the team’s preferred answer', ['research objective', 'discussion guide', 'in-depth interview', 'survey sampling', 'conjoint analysis', 'concept test', 'brand awareness survey', 'social listening', 'customer advisory board', 'research triangulation']],
      ['Behavioral', 'resolving disagreement between sales and marketing about lead quality', 'create shared definitions, explicit decisions, and accountable follow-through', 'business outcome, decision speed, and stakeholder confidence', 'hiding uncertainty or assigning blame across teams', ['stakeholder alignment', 'executive communication', 'agency management', 'budget trade-off', 'failed campaign learning', 'cross-functional conflict', 'ambiguous brief', 'deadline negotiation', 'marketing ethics', 'team mentoring']],
    ],
  },
  {
    profession: 'HR', file: 'questionBank.hr.ts', exportName: 'hrQuestions',
    categories: [
      ['Talent Acquisition', 'hiring consistently for a rapidly growing team', 'translate role outcomes into structured, job-related evidence', 'quality of hire, time to fill, and adverse impact', 'relying on intuition, pedigree, or inconsistent interviews', ['job analysis', 'competency scorecard', 'structured interview', 'behavioral interview', 'work-sample test', 'candidate slate', 'inter-rater reliability', 'reference check', 'candidate experience', 'offer acceptance rate']],
      ['Employee Relations', 'investigating a complaint involving a manager and direct report', 'gather facts impartially, document decisions, and apply policy consistently', 'resolution time, recurrence, and employee trust', 'promising absolute confidentiality or prejudging the outcome', ['intake assessment', 'investigation plan', 'witness interview', 'credibility assessment', 'progressive discipline', 'grievance procedure', 'conflict mediation', 'retaliation protection', 'case documentation', 'workplace restoration']],
      ['Performance', 'addressing repeated missed expectations by an otherwise valued employee', 'set observable expectations and deliver timely, specific feedback', 'goal attainment, improvement, and rating consistency', 'saving feedback for the annual review or using vague labels', ['SMART objective', 'performance improvement plan', 'calibration meeting', 'continuous feedback', 'rating bias', 'goal cascading', 'midyear review', 'performance evidence', 'manager coaching', 'succession readiness']],
      ['Learning', 'closing a capability gap across a distributed workforce', 'diagnose the performance cause before selecting a learning intervention', 'behavior change, proficiency, and business impact', 'treating attendance or satisfaction as proof of skill transfer', ['training needs analysis', 'learning objective', '70-20-10 model', 'spaced practice', 'skills assessment', 'cohort learning', 'manager reinforcement', 'learning transfer', 'Kirkpatrick evaluation', 'career pathway']],
      ['Compensation', 'reviewing pay after evidence of inequity across comparable roles', 'balance internal equity, external competitiveness, and affordability', 'pay equity, compa-ratio, retention, and total cost', 'making unexplained exceptions that create new inequities', ['job evaluation', 'salary range', 'market benchmark', 'compa-ratio', 'pay compression', 'merit matrix', 'short-term incentive', 'long-term incentive', 'total rewards statement', 'pay equity regression']],
      ['People Analytics', 'investigating high regrettable turnover in one business unit', 'frame an actionable workforce question and protect employee privacy', 'validated insight, fairness, and decision impact', 'presenting correlation as causation or exposing small groups', ['turnover cohort', 'survival analysis', 'engagement driver analysis', 'span of control', 'absence rate', 'workforce dashboard', 'data minimization', 'anonymization threshold', 'predictive attrition model', 'selection validation']],
      ['Compliance', 'updating people practices after a regulatory change', 'apply current law and policy with consistent records and escalation', 'audit findings, case timeliness, and legal exposure', 'giving unsupported legal conclusions or applying rules selectively', ['record retention', 'reasonable accommodation', 'protected leave', 'wage and hour classification', 'anti-harassment policy', 'background check consent', 'works council consultation', 'data privacy request', 'mandatory reporting', 'compliance audit']],
      ['Engagement', 'responding to a survey that shows low trust in leadership', 'identify local drivers and co-create owned action plans', 'driver movement, retention, participation, and follow-through', 'running repeated surveys without visible action', ['engagement index', 'pulse survey', 'employee net promoter score', 'action planning', 'focus group', 'psychological safety', 'recognition program', 'manager effectiveness', 'burnout indicator', 'stay interview']],
      ['Workforce Planning', 'preparing talent capacity for a three-year expansion', 'connect future capabilities and capacity to business scenarios', 'critical-skill coverage, vacancy risk, and workforce cost', 'forecasting headcount from historical averages alone', ['demand forecast', 'supply analysis', 'skills inventory', 'gap analysis', 'build-buy-borrow strategy', 'scenario planning', 'critical role', 'succession bench', 'contingent workforce', 'location strategy']],
      ['Behavioral', 'advising leaders on a sensitive decision with incomplete facts', 'combine empathy, evidence, consistency, and clear boundaries', 'stakeholder trust and sustainable people outcomes', 'avoiding necessary conflict to preserve short-term harmony', ['confidential conversation', 'ethical escalation', 'executive influence', 'policy exception', 'organizational change', 'difficult feedback', 'manager disagreement', 'employee advocacy', 'crisis response', 'HR credibility']],
    ],
  },
  {
    profession: 'Finance', file: 'questionBank.finance.ts', exportName: 'financeQuestions',
    categories: [
      ['Accounting', 'closing the books for a company with subscription revenue', 'apply accrual logic and reconcile statements to underlying events', 'close accuracy, reconciliation breaks, and materiality', 'confusing accounting recognition with cash timing', ['revenue recognition', 'matching principle', 'accrued expense', 'deferred revenue', 'allowance for doubtful accounts', 'inventory write-down', 'impairment test', 'lease accounting', 'consolidation entry', 'cash-flow reconciliation']],
      ['Valuation', 'valuing a business with volatile growth and margins', 'triangulate cash-flow, market, and transaction evidence', 'valuation range and sensitivity to key drivers', 'presenting a single precise value without exposing assumptions', ['discounted cash flow', 'weighted average cost of capital', 'terminal value', 'enterprise value bridge', 'trading comparables', 'precedent transactions', 'control premium', 'minority discount', 'sum-of-the-parts', 'sensitivity table']],
      ['FP&A', 'reforecasting after revenue misses plan midway through the year', 'connect operational drivers to an integrated financial forecast', 'forecast accuracy, bias, and decision usefulness', 'rolling forward the budget without updating business drivers', ['driver-based forecast', 'rolling forecast', 'budget variance', 'price-volume-mix analysis', 'headcount plan', 'revenue bridge', 'expense run rate', 'scenario model', 'forecast bias', 'management reporting pack']],
      ['Corporate Finance', 'choosing between competing investments under a capital constraint', 'compare risk-adjusted returns with strategic and liquidity constraints', 'NPV, IRR, payback, and return on invested capital', 'using one return metric without considering scale or timing', ['net present value', 'internal rate of return', 'modified IRR', 'payback period', 'economic value added', 'capital rationing', 'debt capacity', 'dividend policy', 'share repurchase', 'working-capital investment']],
      ['Risk', 'assessing exposure during a severe but plausible market shock', 'identify exposure, quantify scenarios, and choose proportionate controls', 'stress loss, limit utilization, and residual exposure', 'assuming historical volatility captures every tail event', ['value at risk', 'expected shortfall', 'stress testing', 'scenario analysis', 'counterparty risk', 'credit spread risk', 'duration risk', 'foreign-exchange hedge', 'commodity hedge', 'risk appetite']],
      ['Markets', 'explaining a portfolio return relative to its benchmark', 'separate fundamental drivers from factor, positioning, and liquidity effects', 'risk-adjusted return and benchmark attribution', 'making directional claims without a horizon or risk budget', ['alpha', 'beta', 'Sharpe ratio', 'yield curve', 'duration', 'convexity', 'credit spread', 'liquidity premium', 'factor exposure', 'performance attribution']],
      ['Modeling', 'reviewing a model before it supports an investment decision', 'build transparent driver schedules with checks and sensitivities', 'model integrity, error rate, and scenario range', 'hard-coding assumptions inside formulas or hiding circularity', ['model audit', 'assumption schedule', 'three-statement linkage', 'circular reference', 'debt schedule', 'working-capital schedule', 'scenario switch', 'error check', 'data table', 'model documentation']],
      ['Treasury', 'protecting liquidity through an uncertain demand period', 'forecast cash and manage funding, currency, and counterparty exposure', 'liquidity buffer, cash conversion, and funding cost', 'optimizing yield while ignoring availability of cash', ['thirteen-week cash forecast', 'liquidity reserve', 'cash pooling', 'revolver', 'covenant headroom', 'foreign-exchange forward', 'interest-rate swap', 'counterparty limit', 'bank fee analysis', 'cash conversion cycle']],
      ['Controls', 'designing controls after a material reporting error', 'place preventive and detective controls around the underlying risk', 'exceptions, remediation time, and residual risk', 'adding approvals that do not address the failure mode', ['segregation of duties', 'three-way match', 'account reconciliation', 'journal-entry approval', 'access review', 'management review control', 'control evidence', 'key control', 'deficiency assessment', 'remediation testing']],
      ['Behavioral', 'challenging an optimistic forecast owned by a senior leader', 'explain evidence and trade-offs in clear business language', 'decision quality, forecast ownership, and stakeholder trust', 'using technical detail to avoid a recommendation', ['forecast challenge', 'executive presentation', 'commercial partnership', 'cost reduction', 'investment recommendation', 'data discrepancy', 'deadline pressure', 'ethical concern', 'process improvement', 'finance mentoring']],
    ],
  },
  {
    profession: 'Business Analysis', file: 'questionBank.businessAnalysis.ts', exportName: 'businessAnalysisQuestions',
    categories: [
      ['Requirements', 'defining a workflow before engineering begins', 'elicit the underlying need and express observable, testable outcomes', 'acceptance coverage, ambiguity, and requirement stability', 'documenting requested features without examining the problem', ['business requirement', 'functional requirement', 'non-functional requirement', 'acceptance criterion', 'business rule', 'use case', 'user story', 'requirements traceability', 'requirements baseline', 'requirements validation']],
      ['Stakeholders', 'aligning groups with conflicting incentives and decision power', 'map influence, impact, needs, and explicit decision rights', 'decision latency, participation, and alignment', 'inviting every stakeholder into every decision', ['stakeholder map', 'RACI matrix', 'power-interest grid', 'decision owner', 'subject-matter expert', 'facilitation plan', 'communication plan', 'escalation path', 'stakeholder interview', 'conflict resolution']],
      ['Process', 'redesigning an order process with long delays and rework', 'visualize current flow, quantify waste, and test a feasible future state', 'cycle time, error rate, handoffs, and first-pass yield', 'automating a broken process before simplifying it', ['SIPOC', 'BPMN diagram', 'value-stream map', 'root-cause analysis', 'five whys', 'swimlane diagram', 'bottleneck analysis', 'future-state process', 'process control', 'standard operating procedure']],
      ['Data', 'reconciling dashboards that report different values for the same KPI', 'define metrics and lineage consistently before drawing conclusions', 'data quality, reconciliation accuracy, and decision impact', 'selecting evidence that supports a preferred solution', ['data dictionary', 'source-to-target mapping', 'data lineage', 'metric definition', 'data profiling', 'duplicate detection', 'referential integrity', 'master data', 'data reconciliation', 'data governance']],
      ['Agile', 'delivering value when the solution remains uncertain', 'slice outcomes into independently valuable, testable increments', 'lead time, accepted stories, and realized value', 'using a story template as a substitute for discovery', ['product backlog', 'story refinement', 'definition of ready', 'definition of done', 'minimum viable product', 'vertical slice', 'spike', 'sprint review', 'backlog prioritization', 'release planning']],
      ['Modeling', 'making complex rules understandable to business and technical teams', 'choose the simplest model that exposes decisions and dependencies', 'model validation and ambiguity removed', 'creating diagrams too complex for stakeholders to verify', ['decision table', 'decision tree', 'entity-relationship diagram', 'state diagram', 'context diagram', 'data-flow diagram', 'domain model', 'business capability map', 'CRUD matrix', 'prototype']],
      ['Testing', 'preparing business acceptance for a high-risk release', 'derive scenarios from rules, risks, and acceptance criteria', 'requirement coverage, defect escape, and business readiness', 'testing only the happy path described by developers', ['user acceptance test', 'test scenario', 'boundary value', 'negative test', 'requirements coverage', 'defect triage', 'test data', 'regression test', 'business sign-off', 'production validation']],
      ['Change', 'introducing a system that changes roles and daily work', 'assess people, process, data, technology, and control impacts', 'adoption, readiness, proficiency, and benefit realization', 'assuming technical deployment automatically creates adoption', ['change-impact assessment', 'readiness assessment', 'training plan', 'stakeholder resistance', 'change champion', 'cutover plan', 'business continuity', 'operating-model change', 'adoption metric', 'hypercare']],
      ['Solution Evaluation', 'deciding whether a delivered solution achieved its business case', 'compare realized outcomes with baseline benefits and total cost', 'benefit realization, utilization, and total cost of ownership', 'declaring success because scope shipped on schedule', ['business case', 'cost-benefit analysis', 'benefits register', 'baseline metric', 'post-implementation review', 'total cost of ownership', 'solution limitation', 'vendor scorecard', 'service-level agreement', 'continuous improvement backlog']],
      ['Behavioral', 'facilitating a decision when evidence and opinions conflict', 'surface assumptions, manage conflict, and record a traceable decision', 'alignment, decision quality, and durable commitment', 'forcing consensus by suppressing dissent', ['workshop facilitation', 'active listening', 'neutral questioning', 'assumption log', 'decision log', 'scope negotiation', 'executive summary', 'cross-team dependency', 'ethical escalation', 'analyst mentoring']],
    ],
  },
  {
    profession: 'Product Management', file: 'questionBank.productManagement.ts', exportName: 'productManagementQuestions',
    categories: [
      ['Discovery', 'testing whether a painful customer problem is worth solving', 'test the riskiest customer and business assumptions cheaply', 'validated learning and assumption reduction', 'building a complete solution before testing demand', ['problem interview', 'solution interview', 'assumption map', 'opportunity solution tree', 'prototype test', 'concierge test', 'fake-door test', 'customer observation', 'jobs-to-be-done interview', 'discovery sprint']],
      ['Strategy', 'choosing where a product can win over the next three years', 'select a target problem and coherent advantage aligned to company goals', 'strategic progress and sustainable differentiation', 'calling a feature list or revenue target a strategy', ['product vision', 'strategic choice', 'target segment', 'competitive advantage', 'value proposition', 'business model', 'market entry', 'platform strategy', 'build-buy-partner decision', 'strategy narrative']],
      ['Prioritization', 'choosing among valuable requests with limited engineering capacity', 'compare expected value, confidence, effort, risk, and strategic fit', 'outcome impact and opportunity cost', 'letting the loudest stakeholder determine the roadmap', ['RICE score', 'Kano model', 'cost of delay', 'weighted shortest job first', 'impact-effort matrix', 'opportunity scoring', 'must-should-could-wont', 'technical debt allocation', 'portfolio balance', 'priority override']],
      ['Metrics', 'determining whether users receive durable product value', 'define an outcome metric with diagnostic and harm guardrails', 'activation, retention, frequency, and customer value', 'optimizing engagement while ignoring quality or user harm', ['north-star metric', 'activation event', 'retention cohort', 'daily-to-monthly active ratio', 'funnel conversion', 'guardrail metric', 'leading indicator', 'lagging indicator', 'metric tree', 'counter-metric']],
      ['Roadmapping', 'communicating direction while dependencies and discovery remain uncertain', 'sequence outcomes and learning while making commitment levels explicit', 'goal progress, learning velocity, and forecast confidence', 'presenting speculative dates as guaranteed commitments', ['outcome roadmap', 'now-next-later roadmap', 'theme', 'product objective', 'roadmap dependency', 'confidence level', 'release milestone', 'roadmap review', 'stakeholder request', 'roadmap trade-off']],
      ['Execution', 'shipping a cross-functional initiative with material delivery risk', 'clarify scope, risks, decisions, and acceptance while empowering specialists', 'lead time, quality, and outcome attainment', 'micromanaging implementation instead of resolving ambiguity', ['product requirements document', 'definition of done', 'scope cut', 'dependency map', 'risk register', 'launch checklist', 'go-live criterion', 'incident response', 'beta program', 'retrospective']],
      ['Growth', 'improving conversion without damaging long-term retention', 'improve the path from acquisition to repeated retained value', 'activation, cohort retention, expansion, and payback', 'using dark patterns to inflate short-term conversion', ['acquisition loop', 'activation moment', 'viral coefficient', 'referral loop', 'onboarding friction', 'habit loop', 'freemium conversion', 'expansion revenue', 'churn reduction', 'growth accounting']],
      ['UX', 'choosing a design for a frequent and error-prone customer task', 'combine user evidence, usability, accessibility, and technical constraints', 'task success, error rate, satisfaction, and accessibility', 'treating internal preference as user evidence', ['usability test', 'heuristic evaluation', 'information architecture', 'accessibility audit', 'user journey map', 'service blueprint', 'design system', 'progressive disclosure', 'empty state', 'error recovery']],
      ['Experimentation', 'deciding whether a product change caused an observed metric increase', 'state a falsifiable hypothesis and predefine success and guardrails', 'incremental effect, uncertainty, and practical significance', 'stopping a test as soon as a favorable result appears', ['experiment hypothesis', 'randomization unit', 'sample-size calculation', 'minimum detectable effect', 'control group', 'novelty effect', 'network effect', 'sequential testing', 'experiment guardrail', 'holdout group']],
      ['Behavioral', 'making a difficult product decision without unanimous agreement', 'create context, invite challenge, and own an explicit decision', 'team clarity, trust, and customer outcome', 'avoiding ownership because evidence is incomplete', ['stakeholder disagreement', 'failed launch', 'executive pushback', 'engineering conflict', 'customer escalation', 'ambiguous problem', 'resource reduction', 'ethical product choice', 'team motivation', 'product mentoring']],
    ],
  },
  {
    profession: 'Sales', file: 'questionBank.sales.ts', exportName: 'salesQuestions',
    categories: [
      ['Prospecting', 'earning a first conversation with a high-value account', 'use account signals and a relevant business hypothesis to earn attention', 'qualified meeting rate, reply quality, and pipeline created', 'sending generic volume without relevance or consent', ['ideal customer profile', 'account trigger', 'persona hypothesis', 'cold-call opener', 'permission-based opener', 'email personalization', 'multi-threaded outreach', 'social selling', 'cadence design', 'prospecting conversion']],
      ['Discovery', 'understanding why a buyer might change an established process', 'uncover business impact, urgency, stakeholders, and decision process', 'qualified progression and quality of agreed next steps', 'pitching before understanding the customer problem', ['open-ended question', 'current-state process', 'business pain', 'impact question', 'desired outcome', 'compelling event', 'decision criterion', 'decision process', 'economic buyer', 'mutual next step']],
      ['Qualification', 'deciding whether an opportunity deserves more selling resources', 'test pain, value, authority, process, timing, and competition', 'forecast accuracy, stage conversion, and disqualification rate', 'keeping weak deals open to preserve reported coverage', ['MEDDICC', 'BANT', 'champion', 'economic buyer', 'decision criteria', 'decision process', 'identify pain', 'competition', 'paper process', 'disqualification']],
      ['Demo', 'showing a solution to technical and business stakeholders', 'connect selected capabilities to the buyer workflow and outcomes', 'technical validation, engagement, and next-step commitment', 'showing every feature regardless of relevance', ['demo agenda', 'discovery recap', 'value hypothesis', 'role-based demo', 'proof point', 'technical validation', 'demo environment', 'success criterion', 'parking-lot question', 'demo close']],
      ['Negotiation', 'protecting value while reaching a workable commercial agreement', 'trade variables deliberately and receive value for every concession', 'win rate, margin, concession quality, and cycle time', 'discounting without a reciprocal commitment', ['negotiation plan', 'BATNA', 'reservation point', 'anchor', 'give-get', 'concession ladder', 'package option', 'procurement tactic', 'legal redline', 'walk-away condition']],
      ['Objections', 'responding when a buyer questions price, fit, or timing', 'clarify the concern, validate it, and respond with relevant evidence', 'objection resolution and opportunity progression', 'arguing with the buyer or dismissing the concern', ['price objection', 'timing objection', 'competitor objection', 'build-versus-buy objection', 'security objection', 'authority objection', 'status-quo objection', 'risk objection', 'objection isolation', 'evidence-based response']],
      ['Pipeline', 'maintaining an honest view of enough opportunities to hit target', 'use buyer evidence, dated next actions, and consistent stage criteria', 'coverage, velocity, aging, and stage conversion', 'advancing deals based only on seller activity', ['pipeline coverage', 'stage exit criterion', 'deal aging', 'next-step hygiene', 'pipeline velocity', 'stage conversion', 'stalled deal', 'pipeline review', 'deal inspection', 'pipeline generation gap']],
      ['Account Management', 'expanding an account while protecting the existing relationship', 'deliver realized value and identify new stakeholder outcomes', 'retention, adoption, expansion, and customer health', 'contacting the customer only near renewal', ['success plan', 'business review', 'value realization', 'stakeholder map', 'white-space analysis', 'renewal risk', 'adoption plan', 'cross-sell', 'upsell', 'executive sponsor']],
      ['Forecasting', 'predicting quarter outcomes despite uncertain deal timing', 'combine buyer evidence, historical conversion, and explicit risk', 'forecast accuracy, slippage, and calibration', 'forecasting from seller confidence or target pressure alone', ['commit category', 'best case', 'pipeline category', 'forecast call', 'deal slippage', 'weighted pipeline', 'historical conversion', 'close-date evidence', 'forecast risk', 'forecast calibration']],
      ['Behavioral', 'recovering from a loss while maintaining customer and team trust', 'learn from evidence, communicate honestly, and coordinate resources', 'consistent attainment, learning, and customer trust', 'blaming leads, product, or pricing for every loss', ['lost-deal review', 'quota setback', 'territory planning', 'team selling', 'customer escalation', 'ethical selling', 'manager coaching', 'cross-functional conflict', 'time management', 'sales resilience']],
    ],
  },
];

const dataScienceTopics = [
  ['Statistics', 'bias-variance trade-off', 'The bias-variance trade-off balances systematic underfitting error against sensitivity to the training sample.', 'compare learning curves and validation error while adjusting model complexity', 'assuming a more complex model always generalizes better'],
  ['Statistics', 'confidence interval', 'A range produced by a procedure that captures the true parameter at its stated long-run frequency.', 'report the estimate, interval, assumptions, and practical interpretation', 'saying there is a 95% probability the fixed parameter lies in one computed frequentist interval'],
  ['Statistics', 'p-value versus effect size', 'A p-value measures compatibility with a null model, while effect size measures the magnitude of the observed difference.', 'use both uncertainty and practical significance to make the decision', 'treating statistical significance as proof of a large useful effect'],
  ['Statistics', 'central limit theorem', 'Under suitable conditions, standardized sample means approach a normal distribution as sample size grows.', 'justify approximate inference while checking dependence and heavy-tail assumptions', 'claiming every raw variable becomes normally distributed'],
  ['Statistics', 'bootstrap resampling', 'Repeated sampling with replacement from observed data approximates a statistic’s sampling distribution.', 'estimate uncertainty when analytic formulas are difficult and observations are representative', 'resampling without replacement and calling it a bootstrap'],
  ['Machine Learning', 'logistic regression', 'A linear model of log-odds that converts a weighted feature sum into a class probability with the sigmoid function.', 'regularize features, check calibration, and interpret coefficients on the log-odds scale', 'treating its output as an unbounded continuous prediction'],
  ['Machine Learning', 'random forest', 'An ensemble of decorrelated decision trees trained on bootstrap samples and random feature subsets.', 'tune depth and feature sampling, then validate out-of-sample performance', 'assuming bagged trees extrapolate smoothly beyond the training range'],
  ['Machine Learning', 'gradient boosting', 'A sequential ensemble in which each new weak learner reduces errors made by the current model.', 'control learning rate, tree complexity, and number of rounds with validation data', 'training every tree independently and averaging them like a random forest'],
  ['Machine Learning', 'support vector machine', 'A classifier that maximizes margin and can use kernels to represent nonlinear boundaries.', 'scale features and tune the regularization and kernel parameters', 'interpreting raw margins as calibrated probabilities by default'],
  ['Machine Learning', 'k-nearest neighbors', 'A nonparametric method that predicts from labels or values of nearby training examples.', 'scale features and choose k using validation suited to the data density', 'expecting fast inference and stable distances in very high dimensions without preprocessing'],
  ['Feature Engineering', 'target leakage', 'Information unavailable at prediction time enters a feature and creates unrealistically strong validation performance.', 'define the prediction timestamp and audit every feature’s availability at that point', 'keeping post-outcome fields because cross-validation is random'],
  ['Feature Engineering', 'one-hot encoding', 'A categorical value is represented by indicator columns rather than an artificial numeric ordering.', 'handle unseen levels and control cardinality within the fitted preprocessing pipeline', 'assigning arbitrary integers and assuming equal spacing is meaningful'],
  ['Feature Engineering', 'feature scaling', 'Standardization or normalization puts numeric features on comparable scales for scale-sensitive algorithms.', 'fit scaling parameters on training data and apply them unchanged to later data', 'computing means and variances from the full dataset before splitting'],
  ['Feature Engineering', 'interaction feature', 'A combined feature lets a model represent an effect that depends on two variables jointly.', 'add interactions supported by domain logic and validate incremental generalization', 'creating every possible interaction without regularization or validation'],
  ['Feature Engineering', 'feature store', 'A governed system provides reusable feature definitions consistently for training and online inference.', 'enforce point-in-time correctness, lineage, ownership, and online freshness', 'letting training and serving teams implement separate definitions'],
  ['Model Evaluation', 'precision, recall, and F1', 'Precision measures correctness among positive predictions, recall measures coverage of actual positives, and F1 is their harmonic mean.', 'select the operating threshold from false-positive and false-negative costs', 'using accuracy alone on a highly imbalanced target'],
  ['Model Evaluation', 'ROC AUC versus PR AUC', 'ROC AUC summarizes ranking across false-positive rates, while PR AUC focuses on positive-class precision and recall.', 'prefer PR AUC when rare positives make false positives operationally important', 'assuming either AUC describes calibration at a chosen threshold'],
  ['Model Evaluation', 'probability calibration', 'A calibrated model predicts probabilities that match observed event frequencies over groups of similar scores.', 'inspect reliability curves and use Platt or isotonic calibration on held-out data', 'equating strong ranking AUC with calibrated probabilities'],
  ['Model Evaluation', 'train-validation-test split', 'Training fits parameters, validation selects models, and the untouched test set estimates final generalization.', 'preserve the test set until model and threshold choices are complete', 'repeatedly tuning against test results and still calling them unbiased'],
  ['Model Evaluation', 'k-fold cross-validation', 'Data is partitioned into folds so each fold serves once as validation while the rest train the model.', 'choose grouped, stratified, or time-aware folds that respect dependence', 'randomly splitting records from the same customer across folds'],
  ['Model Evaluation', 'overfitting', 'A model learns sample-specific noise and performs much better on training data than unseen data.', 'simplify or regularize the model and validate on representative held-out data', 'adding capacity until training error reaches zero regardless of validation'],
  ['Model Evaluation', 'class imbalance', 'Rare target classes can make accuracy misleading and leave minority examples poorly learned.', 'use suitable metrics, thresholding, class weights, or carefully validated resampling', 'duplicating data before the split and leaking copies into validation'],
  ['Model Evaluation', 'regularization', 'A penalty or constraint discourages excessive model complexity to improve generalization.', 'tune regularization strength on validation data after scaling where required', 'assuming stronger regularization always improves both bias and variance'],
  ['Python/SQL', 'SQL window function', 'A window function computes across related rows without collapsing them like GROUP BY.', 'use PARTITION BY and ORDER BY for rankings, running totals, and lagged values', 'joining an aggregate back when ROW_NUMBER or LAG directly expresses the task'],
  ['Python/SQL', 'SQL query execution order', 'Logical processing generally evaluates FROM and JOIN, WHERE, GROUP BY, HAVING, SELECT, then ORDER BY.', 'place row filters in WHERE and aggregate filters in HAVING', 'referencing a SELECT alias in WHERE as though SELECT ran first'],
  ['Python/SQL', 'pandas merge', 'DataFrames are joined by explicit keys with inner, left, right, or outer semantics similar to SQL.', 'validate key uniqueness and row counts before and after the merge', 'accepting a many-to-many join that silently multiplies rows'],
  ['Python/SQL', 'vectorized pandas operation', 'Array-level operations move work into optimized implementations and avoid slow Python row loops.', 'prefer vectorized expressions while profiling memory and correctness', 'using iterrows for every transformation regardless of data size'],
  ['Python/SQL', 'reproducible pipeline', 'Deterministic code, pinned dependencies, versioned inputs, and explicit seeds make an analysis repeatable.', 'capture environment, data snapshot, parameters, and tests with the output', 'setting one random seed while allowing changing source data and package versions'],
  ['Experimentation', 'A/B test randomization', 'Random assignment makes treatment and control comparable in expectation, supporting causal attribution.', 'randomize at the unit that receives interference-free treatment and verify balance', 'assigning treatment by user preference and interpreting the difference causally'],
  ['Experimentation', 'statistical power', 'Power is the probability of detecting a specified effect when it truly exists.', 'set alpha, baseline variance, minimum detectable effect, and sample size before launch', 'increasing power by repeatedly peeking and stopping at significance'],
  ['Experimentation', 'multiple testing', 'Testing many hypotheses raises the chance of at least one false positive.', 'pre-register primary metrics or control family-wise error or false discovery rate', 'reporting only the smallest unadjusted p-value'],
  ['Experimentation', 'sample-ratio mismatch', 'Observed treatment allocation differs materially from the planned randomization ratio and may indicate instrumentation failure.', 'investigate assignment, exposure, bots, and missing events before reading outcomes', 'continuing because outcome metrics look statistically significant'],
  ['Experimentation', 'causal confounding', 'A confounder influences both treatment assignment and outcome, creating a noncausal association.', 'use design, adjustment, matching, or natural experiments with explicit assumptions', 'controlling for variables caused by the treatment without considering collider bias'],
  ['Experimentation', 'difference-in-differences', 'The method compares treatment-control changes over time under a parallel-trends assumption.', 'inspect pre-trends and account for time and group structure in uncertainty', 'comparing only post-treatment levels and ignoring baseline differences'],
  ['MLOps', 'data drift', 'The distribution of model inputs changes relative to the reference data.', 'monitor feature distributions and slices, then determine whether performance is affected', 'retraining automatically on every drift alert without checking labels or business change'],
  ['MLOps', 'concept drift', 'The relationship between inputs and target changes, so the old decision function loses validity.', 'monitor delayed outcomes and segment performance in addition to input drift', 'assuming stable input distributions guarantee stable model accuracy'],
  ['MLOps', 'model registry', 'A registry tracks model versions, lineage, evaluation evidence, approvals, and deployment status.', 'promote immutable artifacts through controlled stages with rollback metadata', 'overwriting the production model file without preserving its training context'],
  ['MLOps', 'shadow deployment', 'A candidate model receives production inputs without affecting user-facing decisions.', 'compare latency, outputs, and performance safely before routing real decisions', 'sending half of users candidate decisions and calling that shadow mode'],
  ['MLOps', 'online-offline skew', 'Training feature values differ from values computed during live inference.', 'share feature definitions and test parity with logged production examples', 'debugging only the model artifact while ignoring serving transformations'],
  ['Deep Learning', 'backpropagation', 'Gradients of the loss are propagated through the computation graph using the chain rule.', 'combine stable initialization, optimization, and gradient diagnostics during training', 'updating weights from test-set errors'],
  ['Deep Learning', 'embedding', 'A learned dense vector represents entities so useful semantic or behavioral relationships become geometric.', 'train embeddings on an objective aligned with downstream use and monitor coverage', 'treating vector distance as inherently fair or causally meaningful'],
  ['Deep Learning', 'attention mechanism', 'Attention computes context-dependent weighted combinations of representations.', 'use masks correctly and balance sequence quality against memory and latency cost', 'assuming attention weights are always faithful explanations'],
  ['Deep Learning', 'vanishing gradient', 'Gradients can shrink through many layers or time steps, slowing learning of early representations.', 'use suitable activations, residual connections, normalization, or gated recurrent units', 'fixing the issue by increasing depth without examining gradient norms'],
  ['Deep Learning', 'dropout', 'Randomly masking activations during training regularizes a network by discouraging co-adaptation.', 'enable dropout only in training and tune its rate with validation data', 'keeping dropout active during ordinary deterministic inference'],
  ['Interpretability', 'SHAP value', 'A SHAP value attributes a prediction relative to a baseline using a game-theoretic feature contribution framework.', 'state the background distribution and avoid interpreting association as causation', 'claiming a positive SHAP value proves changing the feature will cause the outcome'],
  ['Interpretability', 'permutation importance', 'A feature is shuffled and the resulting performance loss estimates the model’s reliance on it.', 'measure on held-out data and account for correlated features sharing information', 'computing importance from coefficient magnitude for every model type'],
  ['Interpretability', 'partial dependence', 'Partial dependence averages predictions while varying selected features over the observed dataset.', 'check feature correlation and complement global plots with local diagnostics', 'treating extrapolated combinations as common real-world observations'],
  ['Data Wrangling', 'missing-data mechanism', 'MCAR, MAR, and MNAR describe how missingness relates to observed and unobserved values.', 'investigate causes, add indicators where useful, and validate imputation sensitivity', 'mean-imputing every column before examining why values are absent'],
  ['Data Wrangling', 'many-to-many join', 'Repeated keys on both sides create a Cartesian multiplication within each key.', 'assert expected key cardinality and reconcile row counts and totals after joining', 'dropping duplicates arbitrarily after an unexplained row explosion'],
  ['Behavioral', 'translating a model into a decision', 'A valuable data-science result links predictions to an owner, action, threshold, and measurable outcome.', 'start from decision costs and workflow, then communicate limitations and monitoring', 'leading with algorithm sophistication while leaving the operating decision undefined'],
];

function loadOriginals(fileName) {
  const source = fs.readFileSync(path.join(dataDir, fileName), 'utf8');
  const start = source.indexOf('= [');
  const end = source.lastIndexOf('];');
  return Function(`"use strict"; return ${source.slice(start + 2, end + 1)};`)().slice(0, 25);
}

function optionsFor(correct, wrongs, slot) {
  let wrongIndex = 0;
  return labels.map((label, index) => ({
    label,
    text: index === slot ? correct : wrongs[wrongIndex++],
    is_correct: index === slot,
  }));
}

function professionQuestion(profession, category, concept, categoryIndex, conceptIndex) {
  const [name, scenario, practice, metric, risk] = category;
  const categoryConcepts = category[5];
  const alternativeA = categoryConcepts[(conceptIndex + 2) % categoryConcepts.length];
  const alternativeB = categoryConcepts[(conceptIndex + 5) % categoryConcepts.length];
  const alternativeC = categoryConcepts[(conceptIndex + 7) % categoryConcepts.length];
  const slot = (categoryIndex + conceptIndex) % 4;
  const questionStyles = [
    `What problem does ${concept} solve when ${scenario}, and what should a strong implementation include?`,
    `A team is ${scenario}. How should it use ${concept} to make a defensible decision?`,
    `Which statement best explains ${concept} in the context of ${scenario}?`,
    `What evidence would show that ${concept} is being applied effectively when ${scenario}?`,
  ];
  const correct = `${concept} should help the team ${practice}, with success checked through ${metric}.`;
  const wrongs = [
    `Treat ${concept} as interchangeable with ${alternativeA} and judge both only by activity volume, even if ${metric} deteriorates.`,
    `Use ${alternativeB} as proof that ${concept} needs no assumptions, validation, or owner in this ${name.toLowerCase()} decision.`,
    `Measure ${concept} exclusively through ${alternativeC} while accepting ${risk} as a desirable outcome.`,
  ];
  return {
    profession,
    category: name,
    question: questionStyles[(categoryIndex * 3 + conceptIndex) % questionStyles.length],
    detailed_answer: `${concept} is a concrete ${name.toLowerCase()} practice used to ${practice}. In this situation, the practitioner should define ownership and assumptions, apply the technique to the actual evidence, and evaluate ${metric}. The approach is weak if it results in ${risk} rather than a traceable business decision.`,
    multiple_choice_options: optionsFor(correct, wrongs, slot),
  };
}

function buildProfession(profile) {
  const originals = loadOriginals(profile.file);
  const additions = [];
  for (let conceptIndex = 0; conceptIndex < 10 && additions.length < 75; conceptIndex += 1) {
    profile.categories.forEach((category, categoryIndex) => {
      if (additions.length < 75) {
        additions.push(professionQuestion(profile.profession, category, category[5][conceptIndex], categoryIndex, conceptIndex));
      }
    });
  }
  return [...originals, ...additions];
}

function buildDataScience() {
  return dataScienceTopics.flatMap(([category, concept, explanation, practice, pitfall], topicIndex) => {
    const alternativeA = dataScienceTopics[(topicIndex + 7) % dataScienceTopics.length];
    const alternativeB = dataScienceTopics[(topicIndex + 19) % dataScienceTopics.length];
    const alternativeC = dataScienceTopics[(topicIndex + 31) % dataScienceTopics.length];
    const definitionCorrect = `${concept} means ${explanation.charAt(0).toLowerCase()}${explanation.slice(1)}`;
    const applicationCorrect = `Apply ${concept} by choosing to ${practice}.`;
    const alternativeExplanationA = alternativeA[2].replace(/[.!?]+$/, '');
    const alternativeExplanationB = alternativeB[2].replace(/[.!?]+$/, '');
    return [
      {
        profession: 'Data Science',
        category,
        question: `What does ${concept} mean, and what does it imply for a production data-science workflow?`,
        detailed_answer: `${explanation} In practice, a data scientist should ${practice}. A common mistake is ${pitfall}.`,
        multiple_choice_options: optionsFor(definitionCorrect, [
          `${concept} instead means ${alternativeExplanationA.charAt(0).toLowerCase()}${alternativeExplanationA.slice(1)}; that actually describes ${alternativeA[1]}.`,
          `${concept} instead means ${alternativeExplanationB.charAt(0).toLowerCase()}${alternativeExplanationB.slice(1)}; that actually describes ${alternativeB[1]}.`,
          `${concept} recommends ${pitfall}; this reverses the safeguard the concept is intended to provide.`,
        ], topicIndex % 4),
      },
      {
        profession: 'Data Science',
        category,
        question: `A data scientist needs to make a defensible decision about ${concept}. Which action is most appropriate?`,
        detailed_answer: `The defensible action is to ${practice}. This follows from the fact that ${explanation.charAt(0).toLowerCase()}${explanation.slice(1)} The team should specifically avoid ${pitfall}.`,
        multiple_choice_options: optionsFor(applicationCorrect, [
          `For ${concept}, choose to ${alternativeA[3]}; that action belongs to ${alternativeA[1]} and does not answer this decision.`,
          `For ${concept}, choose to ${alternativeC[3]}; that action belongs to ${alternativeC[1]} and does not address this failure mode.`,
          `For ${concept}, deliberately choose to ${pitfall}, which would invalidate the analysis rather than strengthen it.`,
        ], (topicIndex + 2) % 4),
      },
    ];
  });
}

function validate(items, profession) {
  if (items.length !== 100) throw new Error(`${profession}: expected 100, got ${items.length}`);
  const questions = new Set();
  const optionTexts = new Set();
  const correctSlots = new Set();
  for (const item of items) {
    if (questions.has(item.question)) throw new Error(`${profession}: duplicate question`);
    questions.add(item.question);
    const sentenceCount = (item.detailed_answer.match(/[.!?](?:\s|$)/g) || []).length;
    if (sentenceCount < 2 || sentenceCount > 4) throw new Error(`${profession}: answer length ${sentenceCount}`);
    if (item.multiple_choice_options.length !== 4) throw new Error(`${profession}: options`);
    const correct = item.multiple_choice_options.filter((option) => option.is_correct);
    if (correct.length !== 1) throw new Error(`${profession}: correct count`);
    correctSlots.add(correct[0].label);
    for (const option of item.multiple_choice_options) {
      if (optionTexts.has(option.text)) throw new Error(`${profession}: repeated option "${option.text}"`);
      optionTexts.add(option.text);
    }
  }
  if (correctSlots.size !== 4) throw new Error(`${profession}: correct answer slots not varied`);
}

const itFollowUps = {
  Algorithms: 'Relate the complexity trade-off to the input shape and the alternative algorithms available.',
  'System Design': 'A production design should also state capacity assumptions, failure handling, observability, and operational trade-offs.',
  Backend: 'Validate the implementation choice with tests and production telemetry rather than treating it as a context-free rule.',
  Frontend: 'Also consider user experience, browser behavior, accessibility, and measurable performance.',
  Databases: 'The best choice depends on access patterns, consistency requirements, scale, and operational cost.',
  DevOps: 'Reliable teams automate the practice, define ownership, and verify it through monitoring and recovery exercises.',
  Security: 'Combine this control with least privilege, logging, and layered defenses because no safeguard is sufficient alone.',
  Behavioral: 'Use a situation, task, action, and result narrative with measurable impact and a lesson learned.',
  Networking: 'Verify behavior with request or packet evidence and inspect latency, loss, retries, and timeout boundaries.',
  Testing: 'The goal is trustworthy feedback that catches meaningful regressions without coupling tests to incidental details.',
};

const it = buildIT().map((item) => (item.detailed_answer.match(/[.!?](?:\s|$)/g) || []).length >= 2
  ? item
  : { ...item, detailed_answer: `${item.detailed_answer} ${itFollowUps[item.category]}` });
validate(it, 'IT');
fs.writeFileSync(path.join(dataDir, 'questionBank.it.ts'), serialize('itQuestions', it));

for (const profile of banks) {
  const items = buildProfession(profile);
  validate(items, profile.profession);
  fs.writeFileSync(path.join(dataDir, profile.file), serialize(profile.exportName, items));
}

const dataScience = buildDataScience();
validate(dataScience, 'Data Science');
fs.writeFileSync(path.join(dataDir, 'questionBank.dataScience.ts'), serialize('dataScienceQuestions', dataScience));

console.log('Generated 800 validated, concrete interview questions.');
