import mongoose, { Schema, Document } from 'mongoose';

export interface IInterviewSet extends Document {
  user_id: string; // Chạm tới phần Auth sau, tạm thời để string
  title: string;
  job_description: string;
  difficulty: 'Easy' | 'Medium' | 'Hard';
  questions_count: number;
  created_at: Date;
}

const InterviewSetSchema: Schema = new Schema({
  user_id: { type: String, required: true, default: 'anonymous_user' },
  title: { type: String, required: true },
  job_description: { type: String, required: true },
  difficulty: { type: String, enum: ['Easy', 'Medium', 'Hard'], default: 'Medium' },
  questions_count: { type: Number, default: 0 },
  created_at: { type: Date, default: Date.now }
});

export default mongoose.model<IInterviewSet>('InterviewSet', InterviewSetSchema);