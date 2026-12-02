export const USER_ROLES = [
  'CLIENT',
  'RESTAURANT',
  'LIVREUR',
  'ADMINISTRATEUR',
] as const;

export type UserRole = (typeof USER_ROLES)[number];
