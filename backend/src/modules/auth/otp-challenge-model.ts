import mongoose, { Schema, type Model } from 'mongoose';
import type { OtpChallengeRecord } from './auth-types.js';

const otpChallengeSchema = new Schema<OtpChallengeRecord>(
  {
    telephone: { type: String, required: true, unique: true, trim: true },
    codeHash: { type: String, required: true, select: false },
    expiresAt: { type: Date, required: true },
    failedAttempts: { type: Number, required: true, default: 0, min: 0 },
    lockedUntil: { type: Date, default: null },
    consumedAt: { type: Date, default: null },
    purgeAt: { type: Date, required: true },
  },
  { collection: 'otp_challenges', versionKey: false },
);

otpChallengeSchema.index({ purgeAt: 1 }, { expireAfterSeconds: 0 });

export const OtpChallengeModel: Model<OtpChallengeRecord> =
  (mongoose.models.OtpChallenge as Model<OtpChallengeRecord> | undefined) ??
  mongoose.model<OtpChallengeRecord>('OtpChallenge', otpChallengeSchema);
