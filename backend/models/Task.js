import mongoose from 'mongoose';

const taskSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    title: { type: String, required: true, trim: true, maxlength: 200 },
    course: { type: String, required: true, trim: true, maxlength: 120 },
    description: { type: String, trim: true, maxlength: 5000, default: '' },
    dueDate: { type: Date, default: null },
    priority: { type: String, enum: ['Low', 'Medium', 'High', 'Urgent'], default: 'Medium' },
    status: { type: String, enum: ['Pending', 'To Do', 'In Progress', 'Completed'], default: 'To Do' },
    dueTime: { type: String, match: /^([01]\d|2[0-3]):[0-5]\d$/, default: '' },
    reminderEnabled: { type: Boolean, default: false },
    reminderAt: { type: Date, default: null },
    reminderOffsetMinutes: { type: Number, min: 0, max: 525600, default: null },
    reminderTimezone: { type: String, trim: true, maxlength: 80, default: 'UTC' },
    reminderDeliveredAt: { type: Date, default: null },
    reminderAcknowledgedAt: { type: Date, default: null },
  },
  {
    timestamps: true,
    versionKey: false,
    toJSON: {
      transform(_document, result) {
        result.id = result._id.toString();
        result.userId = result.userId.toString();
        delete result._id;
        return result;
      },
    },
  }
);

taskSchema.index({ userId: 1, status: 1, dueDate: 1 });

export default mongoose.models.Task || mongoose.model('Task', taskSchema);
