import mongoose from 'mongoose';
import dotenv from 'dotenv';
import QuestionBank from '../models/QuestionBank.model.js';
import { fullQuestionBank, PROFESSIONS } from '../data/questionBank.index.js';
import { redis } from '../config/redis.js';

dotenv.config();

const MONGODB_URI = process.env.MONGODB_URI;
if (!MONGODB_URI) {
  throw new Error('Missing MONGODB_URI environment variable.');
}

const clearQuestionBankCache = async () => {
  const keys = [
    'question_bank_categories',
    ...PROFESSIONS.flatMap((profession) => [
      `question_bank_learning_${profession.toLowerCase()}`,
      `question_bank_quiz_${profession.toLowerCase()}_15`,
      `question_bank_quiz_${profession.toLowerCase()}_10`,
      `question_bank_quiz_${profession.toLowerCase()}_20`,
    ]),
  ];

  for (const key of keys) {
    try {
      await redis.del(key);
    } catch (error) {
      console.warn(`Unable to clear Redis key ${key}:`, error);
    }
  }
};

const validateDataset = () => {
  if (!fullQuestionBank.length) {
    throw new Error('Question bank dataset is empty.');
  }

  for (const item of fullQuestionBank) {
    if (!item.profession || !item.question || !item.detailed_answer) {
      throw new Error(`Invalid question entry: ${JSON.stringify(item).slice(0, 120)}`);
    }
    if (!Array.isArray(item.multiple_choice_options) || item.multiple_choice_options.length !== 4) {
      throw new Error(`Question must have exactly 4 options: ${item.question}`);
    }
    const correctCount = item.multiple_choice_options.filter((option) => option.is_correct).length;
    if (correctCount !== 1) {
      throw new Error(`Question must have exactly one correct option: ${item.question}`);
    }
  }

  const missingProfessions = PROFESSIONS.filter(
    (profession) => !fullQuestionBank.some((item) => item.profession === profession)
  );
  if (missingProfessions.length) {
    throw new Error(`Missing professions in dataset: ${missingProfessions.join(', ')}`);
  }
};

const populateQuestionBank = async () => {
  validateDataset();

  await mongoose.connect(MONGODB_URI);
  console.log('Connected to MongoDB.');

  const byProfession = PROFESSIONS.map((profession) => ({
    profession,
    count: fullQuestionBank.filter((item) => item.profession === profession).length,
  }));

  console.log('Replacing question bank collection with full profession dataset...');
  await QuestionBank.deleteMany({});
  await QuestionBank.insertMany(fullQuestionBank);

  console.log('Clearing question-bank Redis cache...');
  await clearQuestionBankCache();

  const total = await QuestionBank.countDocuments();
  console.log('Population complete.');
  console.log(`Total questions in MongoDB: ${total}`);
  for (const row of byProfession) {
    console.log(`  - ${row.profession}: ${row.count}`);
  }

  await mongoose.disconnect();
};

populateQuestionBank().catch(async (error) => {
  console.error('Question bank population failed:', error);
  try {
    await mongoose.disconnect();
  } catch {
    // ignore
  }
  process.exit(1);
});
