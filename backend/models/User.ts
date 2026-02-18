import mongoose, { Schema, Document, Model } from 'mongoose';

export interface IUser extends Document {
  _id: mongoose.Types.ObjectId;
  walletAddress: string;
  name?: string;
  avatar?: string;
  bio?: string;
  timezone?: string;
  difficultyLevel?: 'easy' | 'commitment' | 'hardcore';
  web3Enabled: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const UserSchema = new Schema<IUser>(
  {
    walletAddress: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    name: {
      type: String,
      trim: true,
      maxlength: 100,
    },
    avatar: {
      type: String,
      maxlength: 10, // Emoji or initials
    },
    bio: {
      type: String,
      maxlength: 500,
    },
    timezone: {
      type: String,
      default: 'UTC',
    },
    difficultyLevel: {
      type: String,
      enum: ['easy', 'commitment', 'hardcore'],
      default: 'easy',
    },
    web3Enabled: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
  }
);

// Prevent model recompilation in development
const User: Model<IUser> =
  mongoose.models.User || mongoose.model<IUser>('User', UserSchema);

export default User;
