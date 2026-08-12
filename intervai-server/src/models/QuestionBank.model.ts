import mongoose, { Schema, Document } from 'mongoose';

export type MultipleChoiceOption = {
  label: 'A' | 'B' | 'C' | 'D';
  text: string;
  is_correct: boolean;
};

export interface IQuestionBank extends Document {
  profession: string;
  category: string;
  question: string;
  detailed_answer: string;
  multiple_choice_options: MultipleChoiceOption[];
  created_at: Date;
}

const MultipleChoiceOptionSchema: Schema = new Schema({
  label: { type: String, required: true },
  text: { type: String, required: true },
  is_correct: { type: Boolean, required: true },
});

const QuestionBankSchema: Schema = new Schema({
  profession: { type: String, required: true, index: true },
  category: { type: String, required: true, default: 'General' },
  question: { type: String, required: true },
  detailed_answer: { type: String, required: true },
  multiple_choice_options: { type: [MultipleChoiceOptionSchema], required: true },
  created_at: { type: Date, default: Date.now },
});

QuestionBankSchema.index({ profession: 1, category: 1 });

export default mongoose.model<IQuestionBank>('QuestionBank', QuestionBankSchema);
