/** Opaque ids of a log line (`tid`, `aid`), see docs/identities.md */
export const IDENTITIES_COLUMN = 'identities';

/** `read_json` column of the `identities` object; any other shape reads as no identity */
export const IDENTITIES_JSON_COLUMN = `${IDENTITIES_COLUMN}: 'JSON'`;
