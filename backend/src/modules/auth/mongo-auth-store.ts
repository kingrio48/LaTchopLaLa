import mongoose from 'mongoose';
import type { UserRole } from '@latshop/shared';
import type { AuthUser, OtpChallengeRecord } from './auth-types.js';
import type { AuthStore } from './auth-store.js';
import { OtpChallengeModel } from './otp-challenge-model.js';
import { UtilisateurModel, type UtilisateurRecord } from './utilisateur-model.js';

const toAuthUser = (record: UtilisateurRecord): AuthUser => ({
  id: record._id.toString(),
  telephone: record.telephone,
  ...(record.nom ? { nom: record.nom } : {}),
  roles: record.roles,
  actif: record.actif,
  dateCreation: record.dateCreation,
});

const isDuplicateKeyError = (error: unknown): boolean =>
  typeof error === 'object' && error !== null && 'code' in error && error.code === 11000;

export class MongoAuthStore implements AuthStore {
  async findChallenge(telephone: string): Promise<OtpChallengeRecord | null> {
    return OtpChallengeModel.findOne({ telephone }).select('+codeHash').lean();
  }

  async issueChallenge(
    telephone: string,
    codeHash: string,
    expiresAt: Date,
    purgeAt: Date,
    now: Date,
  ): Promise<boolean> {
    const existing = await OtpChallengeModel.findOne({ telephone }).lean();
    if (existing?.lockedUntil && existing.lockedUntil > now) return false;

    const failedAttempts =
      existing?.lockedUntil && existing.lockedUntil <= now
        ? 0
        : (existing?.failedAttempts ?? 0);

    try {
      const challenge = await OtpChallengeModel.findOneAndUpdate(
        {
          telephone,
          $or: [
            { lockedUntil: null },
            { lockedUntil: { $exists: false } },
            { lockedUntil: { $lte: now } },
          ],
        },
        {
          $set: {
            codeHash,
            expiresAt,
            purgeAt,
            failedAttempts,
            lockedUntil: null,
            consumedAt: null,
          },
          $setOnInsert: { telephone },
        },
        { upsert: true, returnDocument: 'after', runValidators: true },
      );
      return challenge !== null;
    } catch (error) {
      if (isDuplicateKeyError(error)) return false;
      throw error;
    }
  }

  async incrementFailedAttempts(
    telephone: string,
    maxAttempts: number,
    lockedUntil: Date,
    purgeAt: Date,
  ): Promise<number> {
    const challenge = await OtpChallengeModel.findOneAndUpdate(
      { telephone, consumedAt: null },
      [
        {
          $set: {
            failedAttempts: { $add: [{ $ifNull: ['$failedAttempts', 0] }, 1] },
          },
        },
        {
          $set: {
            lockedUntil: {
              $cond: [
                { $gte: ['$failedAttempts', maxAttempts] },
                lockedUntil,
                { $ifNull: ['$lockedUntil', null] },
              ],
            },
            purgeAt: {
              $cond: [
                { $gte: ['$failedAttempts', maxAttempts] },
                purgeAt,
                '$purgeAt',
              ],
            },
          },
        },
      ],
      { returnDocument: 'after', updatePipeline: true },
    ).lean();

    return challenge?.failedAttempts ?? 0;
  }

  async consumeChallenge(
    telephone: string,
    codeHash: string,
    now: Date,
    purgeAt: Date,
  ): Promise<boolean> {
    const consumed = await OtpChallengeModel.findOneAndUpdate(
      {
        telephone,
        codeHash,
        expiresAt: { $gt: now },
        consumedAt: null,
        $or: [
          { lockedUntil: null },
          { lockedUntil: { $exists: false } },
          { lockedUntil: { $lte: now } },
        ],
      },
      { $set: { consumedAt: now, purgeAt, failedAttempts: 0, lockedUntil: null } },
      { returnDocument: 'after' },
    ).lean();

    return consumed !== null;
  }

  async findOrCreateUser(telephone: string): Promise<AuthUser> {
    const existing = await UtilisateurModel.findOne({ telephone }).lean();
    if (existing) return toAuthUser(existing);

    const id = await this.allocateUserId();
    try {
      const user = await UtilisateurModel.create({
        _id: id,
        telephone,
        roles: ['CLIENT'],
        actif: true,
        dateCreation: new Date(),
      });
      return toAuthUser(user.toObject());
    } catch (error) {
      if (!isDuplicateKeyError(error)) throw error;
      const createdByConcurrentRequest = await UtilisateurModel.findOne({ telephone }).lean();
      if (createdByConcurrentRequest) return toAuthUser(createdByConcurrentRequest);
      throw error;
    }
  }

  async findUserById(userId: string): Promise<AuthUser | null> {
    if (!/^\d+$/.test(userId)) return null;
    const user = await UtilisateurModel.findById(BigInt(userId)).lean();
    return user ? toAuthUser(user) : null;
  }

  async updateRoles(userId: string, roles: UserRole[]): Promise<AuthUser | null> {
    if (!/^\d+$/.test(userId)) return null;
    const user = await UtilisateurModel.findByIdAndUpdate(
      BigInt(userId),
      { $set: { roles } },
      { returnDocument: 'after', runValidators: true },
    ).lean();
    return user ? toAuthUser(user) : null;
  }

  private async allocateUserId(): Promise<bigint> {
    const counter = await mongoose.connection
      .collection<{ _id: string; sequence: number }>('counters')
      .findOneAndUpdate(
        { _id: 'utilisateur' },
        { $inc: { sequence: 1 } },
        { upsert: true, returnDocument: 'after' },
      );

    if (!counter) throw new Error('Impossible d’allouer un identifiant utilisateur.');
    return BigInt(counter.sequence);
  }
}
