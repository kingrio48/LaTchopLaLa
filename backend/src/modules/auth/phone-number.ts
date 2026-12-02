import { ApiError } from '../../http/api-error.js';

const CAMEROON_MOBILE_PATTERN = /^\+237[23689]\d{8}$/;

export const normalizeCameroonPhone = (input: string): string => {
  const compact = input.trim().replace(/[\s().-]/g, '');
  const withCountryCode = compact.startsWith('+237')
    ? compact
    : compact.startsWith('237')
      ? `+${compact}`
      : `+237${compact}`;

  if (!CAMEROON_MOBILE_PATTERN.test(withCountryCode)) {
    throw new ApiError(400, 'INVALID_PHONE', 'Saisis un numéro camerounais valide.');
  }

  return withCountryCode;
};
