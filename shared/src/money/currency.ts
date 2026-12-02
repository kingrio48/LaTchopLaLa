export const roundFcfaDown = (amount: number): number => {
  if (!Number.isFinite(amount) || amount < 0) {
    throw new RangeError('Le montant FCFA doit être un nombre fini positif ou nul.');
  }

  return Math.floor(amount);
};

export const formatFcfa = (amount: number): string =>
  new Intl.NumberFormat('fr-CM', {
    style: 'currency',
    currency: 'XAF',
    maximumFractionDigits: 0,
  }).format(roundFcfaDown(amount));
