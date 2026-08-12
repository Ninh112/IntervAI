import mongoose, { Schema, Document } from 'mongoose';

export interface ISessionEvaluation {
  strengths: string;
  weaknesses: string;
  suggestions: string;
  overall_score: number;
  summary: string;
}

export interface IInterviewSession extends Document {
  candidate_id: string;
  profession: string;
  job_title: string;
  job_description: string;
  difficulty: string;
  cv_text: string;
  cv_filename: string;
  question_prompts: string[];
  status: 'pending' | 'in_progress' | 'completed';
  overall_score?: number;
  candidate_profile?: string;
  interview_strategy?: string;
  evaluation?: ISessionEvaluation;
  created_at: Date;
}

const InterviewSessionSchema: Schema = new Schema({
  candidate_id: { type: String, required: true, default: 'guest' },
  profession: { type: String, required: true, default: 'IT' },
  job_title: { type: String, required: true },
  job_description: { type: String, required: true },
  difficulty: { type: String, required: true, default: 'Mid' },
  cv_text: { type: String, default: '' },
  cv_filename: { type: String, default: '' },
  question_prompts: { type: [String], default: [] },
  status: {
    type: String,
    enum: ['pending', 'in_progress', 'completed'],
    default: 'pending',
  },
  overall_score: { type: Number, default: 0 },
  candidate_profile: { type: String, default: '' },
  interview_strategy: { type: String, default: '' },
  evaluation: {
    strengths: { type: String, default: '' },
    weaknesses: { type: String, default: '' },
    suggestions: { type: String, default: '' },
    overall_score: { type: Number, default: 0 },
    summary: { type: String, default: '' },
  },
  created_at: { type: Date, default: Date.now },
});

export default mongoose.model<IInterviewSession>('InterviewSession', InterviewSessionSchema);
