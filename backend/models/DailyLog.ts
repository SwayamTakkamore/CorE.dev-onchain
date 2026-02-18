import mongoose, { Schema, Document, Model } from 'mongoose';

export interface IDailyLog extends Document {
  _id: mongoose.Types.ObjectId;
  userId: mongoose.Types.ObjectId;
  habitId: mongoose.Types.ObjectId;
  date: string; // YYYY-MM-DD format, stored in UTC
  completed: boolean;
  createdAt: Date;
}

const DailyLogSchema = new Schema<IDailyLog>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    habitId: {
      type: Schema.Types.ObjectId,
      ref: 'Habit',
      required: true,
      index: true,
    },
    date: {
      type: String,
      required: true,
      index: true,
      // Format: YYYY-MM-DD
    },
    completed: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
  }
);

// Compound indexes for efficient queries
DailyLogSchema.index({ userId: 1, date: 1 });
DailyLogSchema.index({ userId: 1, habitId: 1, date: 1 }, { unique: true });
DailyLogSchema.index({ habitId: 1, date: 1 });

const DailyLog: Model<IDailyLog> =
  mongoose.models.DailyLog ||
  mongoose.model<IDailyLog>('DailyLog', DailyLogSchema);

export default DailyLog;
