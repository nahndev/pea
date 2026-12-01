export const SUBJECT_UUID_NAMESPACE = '9f2b8c4e-5a1d-4e6b-8c3f-7d0a1b2c3e4f';

export const DEFAULT_SUBJECT_DESCRIPTION = 'All requests';

export const MAX_SUBJECT_SUMMARY_LENGTH = 120;

/** Between the parts of a composite subject, in its description, name and qualifier */
export const SUBJECT_PART_SEPARATOR = ' · ';

/** `[name][source] route`, as built by frontendPageLoads */
export const PAGE_DESCRIPTION_PATTERN = /^((?:\[[^\]]*\])+) (.+)$/;

/** Keyword followed by the table a statement targets, per statement verb */
export const QUERY_TABLE_KEYWORD: Readonly<Record<string, string>> = {
  SELECT: 'FROM',
  DELETE: 'FROM',
  INSERT: 'INTO',
  REPLACE: 'INTO',
  UPDATE: 'UPDATE',
};
