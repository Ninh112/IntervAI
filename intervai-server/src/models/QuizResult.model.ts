import mongoose, { Schema, Document } from 'mongoose';

export interface IQuizResult extends Document {
  user_id: string;
  profession: string;
  score: number;
  total_questions: number;
  correct_count: number;
  created_at: Date;
}

const QuizResultSchema: Schema = new Schema({
  user_id: { type: String, required: true, index: true },
  profession: { type: String, required: true },
  score: { type: Number, required: true, default: 0 },
  total_questions: { type: Number, required: true, default: 0 },
  correct_count: { type: Number, required: true, default: 0 },
  created_at: { type: Date, default: Date.now },
});

export default mongoose.model<IQuizResult>('QuizResult', QuizResultSchema);
