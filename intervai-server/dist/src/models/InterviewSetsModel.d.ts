import mongoose, { Document } from 'mongoose';
export interface IInterviewSet extends Document {
    user_id: string;
    title: string;
    job_description: string;
    difficulty: 'Easy' | 'Medium' | 'Hard';
    questions_count: number;
    created_at: Date;
}
declare const _default: mongoose.Model<IInterviewSet, {}, {}, {}, Document<unknown, {}, IInterviewSet, {}, mongoose.DefaultSchemaOptions> & IInterviewSet & Required<{
    _id: mongoose.Types.ObjectId;
}> & {
    __v: number;
} & {
    id: string;
}, any, IInterviewSet>;
export default _default;
//# sourceMappingURL=InterviewSetsModel.d.ts.map