export const BASE_URL = 'https://www.oakcodeandtechsolutions.com';

export const SITE_NAME = 'OakCodeAndTechSolutions';
export const SITE_AUTHOR = 'Ricky Oakley';
export const SITE_DESCRIPTION =
  'Ricky Oakley is a Melbourne A-Grade electrician and web developer. Explore his interactive 3D house, see his projects or request a quote.';

export const ELECTRICAL_REGISTRATION = { contractor: '29212', electrician: 'A61270' } as const;
export const ELECTRICAL_CREDENTIALS = `REC ${ELECTRICAL_REGISTRATION.contractor} · A-Grade licence ${ELECTRICAL_REGISTRATION.electrician} · Fully insured`;

export const DEFAULT_OG_IMAGE = `${BASE_URL}/images/share/oak.jpg`;
