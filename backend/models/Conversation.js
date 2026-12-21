import mongoose from 'mongoose';

const conversationSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  messages: [{
    role: { type: String, enum: ['user', 'assistant'], required: true },
    content: { type: String, required: true, trim: true, maxlength: 4000 },
    createdAt: { type: Date, default: Date.now },
  }],
}, { timestamps: true, versionKey: false });

conversationSchema.index({ userId: 1, updatedAt: -1 });
export default mongoose.models.Conversation || mongoose.model('Conversation', conversationSchema);
