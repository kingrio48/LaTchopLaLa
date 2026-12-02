import mongoose, { Schema, type Model } from 'mongoose';
import { USER_ROLES } from '@latshop/shared';
import type { UserRole } from '@latshop/shared';

export interface UtilisateurRecord {
  _id: bigint;
  telephone: string;
  nom?: string;
  motDePasseHache?: string;
  roles: UserRole[];
  actif: boolean;
  dateCreation: Date;
}

const utilisateurSchema = new Schema<UtilisateurRecord>(
  {
    _id: { type: Schema.Types.BigInt, required: true },
    telephone: { type: String, required: true, unique: true, trim: true },
    nom: { type: String, trim: true, maxlength: 120 },
    motDePasseHache: { type: String, select: false },
    roles: {
      type: [String],
      enum: USER_ROLES,
      required: true,
      default: ['CLIENT'],
      validate: {
        validator: (roles: string[]) => roles.length > 0 && new Set(roles).size === roles.length,
        message: 'Un compte doit avoir au moins un rôle unique.',
      },
    },
    actif: { type: Boolean, required: true, default: true },
    dateCreation: { type: Date, required: true, default: Date.now },
  },
  { collection: 'utilisateurs', versionKey: false },
);

export const UtilisateurModel: Model<UtilisateurRecord> =
  (mongoose.models.Utilisateur as Model<UtilisateurRecord> | undefined) ??
  mongoose.model<UtilisateurRecord>('Utilisateur', utilisateurSchema);
