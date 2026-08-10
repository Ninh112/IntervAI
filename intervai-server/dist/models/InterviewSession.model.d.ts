import mongoose, { Document } from 'mongoose';
export interface IInterviewSession extends Document {
    candidate_id: string;
    job_title: string;
    job_description: string;
    difficulty: string;
    status: 'pending' | 'in_progress' | 'completed';
    overall_score?: number;
    created_at: Date;
}
declare const _default: mongoose.Model<IInterviewSession, {}, {}, {}, Document<unknown, {}, IInterviewSession, {}, mongoose.DefaultSchemaOptions> & IInterviewSession & Required<{
    _id: mongoose.Types.ObjectId;
}> & {
    __v: number;
} & {
    id: string;
}, any, IInterviewSession>;
export default _default;
//# sourceMappingURL=InterviewSession.model.d.ts.map