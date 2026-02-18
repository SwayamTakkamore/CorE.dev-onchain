import mongoose, { Schema, Document, Model } from 'mongoose';

export interface IHabit extends Document {
  _id: mongoose.Types.ObjectId;
  userId: mongoose.Types.ObjectId;
  name: string;
  color: string;
  emoji?: string;
  monthlyGoal: number;
  active: boolean;
  createdAt: Date;
}

const HabitSchema = new Schema<IHabit>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100,
    },
    color: {
      type: String,
      required: true,
      default: '#6B7280', // neutral gray
    },
    emoji: {
      type: String,
      maxlength: 2,
    },
    monthlyGoal: {
      type: Number,
      required: true,
      min: 1,
      max: 31,
      default: 20,
    },
    active: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
  }
);

// Compound index for efficient queries
HabitSchema.index({ userId: 1, active: 1 });

const Habit: Model<IHabit> =
  mongoose.models.Habit || mongoose.model<IHabit>('Habit', HabitSchema);

export default Habit;
