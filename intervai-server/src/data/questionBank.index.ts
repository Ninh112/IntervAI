import { itQuestions } from './questionBank.it.js';
import { marketingQuestions } from './questionBank.marketing.js';
import { hrQuestions } from './questionBank.hr.js';
import { financeQuestions } from './questionBank.finance.js';
import { businessAnalysisQuestions } from './questionBank.businessAnalysis.js';
import { productManagementQuestions } from './questionBank.productManagement.js';
import { salesQuestions } from './questionBank.sales.js';
import { dataScienceQuestions } from './questionBank.dataScience.js';

export const PROFESSIONS = [
  'IT',
  'Marketing',
  'HR',
  'Finance',
  'Business Analysis',
  'Product Management',
  'Sales',
  'Data Science',
] as const;

export const fullQuestionBank = [
  ...itQuestions,
  ...marketingQuestions,
  ...hrQuestions,
  ...financeQuestions,
  ...businessAnalysisQuestions,
  ...productManagementQuestions,
  ...salesQuestions,
  ...dataScienceQuestions,
];
