import mongoose, { Document } from 'mongoose';
export interface IInteractionLog extends Document {
    session_id: mongoose.Types.ObjectId;
    turn_number: number;
    ai_question: string;
    user_answer_transcript: string;
    ai_feedback: string;
    score?: number;
}
declare const _default: mongoose.Model<IInteractionLog, {}, {}, {}, Document<unknown, {}, IInteractionLog, {}, mongoose.DefaultSchemaOptions> & IInteractionLog & Required<{
    _id: mongoose.Types.ObjectId;
}> & {
    __v: number;
} & {
    id: string;
}, any, IInteractionLog>;
export default _default;
//# sourceMappingURL=InteractionLog.model.d.ts.map