import { AnalysisSchema, IssueTemplatePlaceholder, PlatformFeature, PlatformType } from '@tomato/constants';

export const PLATFORM_LABEL: Record<PlatformType, string> = {
  [PlatformType.JIRA]: 'Jira',
};

export const PLATFORM_FEATURE_OPTIONS: { value: PlatformFeature; label: string; description: string }[] = [
  { value: PlatformFeature.ISSUE_CREATE, label: 'Create issues', description: 'Adds Export to Jira to the issues page: one Jira issue per selected issue.' },
];

export const JIRA_API_TOKEN_URL = 'https://id.atlassian.com/manage-profile/security/api-tokens';

export const JIRA_FIELD_ERRORS: Record<string, string> = {
  required: 'This field is required.',
  too_long: 'Must be at most 255 characters.',
  too_long_url: 'Must be at most 1024 characters.',
  invalid_url: 'Use an https URL, e.g. https://your-site.atlassian.net.',
  invalid_email: 'Enter a valid email.',
  too_long_token: 'Must be at most 1024 characters.',
  required_project: 'Pick a project.',
  required_issue_type: 'Pick an issue type.',
  too_long_label: 'Each label must be at most 255 characters.',
  invalid_label: 'Labels cannot contain spaces.',
  too_many_labels: 'Use at most 20 labels.',
  required_summary: 'Enter a summary.',
  too_long_summary: 'Must be at most 1000 characters.',
  too_long_description: 'The description is too long.',
  invalid_parent_key: 'Use a Jira issue key, e.g. PROJ-123.',
  invalid: 'This value is not valid.',
};

export const ISSUE_TEMPLATE_PLACEHOLDER_OPTIONS: { value: IssueTemplatePlaceholder; label: string; description: string }[] = [
  { value: IssueTemplatePlaceholder.TITLE, label: 'Title', description: 'Copy as title: rule and subject' },
  { value: IssueTemplatePlaceholder.DETAILS, label: 'Details', description: 'What the issue found' },
  { value: IssueTemplatePlaceholder.RULE, label: 'Rule', description: 'The rule name' },
  { value: IssueTemplatePlaceholder.SEVERITY, label: 'Severity', description: 'Low to critical' },
  { value: IssueTemplatePlaceholder.STATUS, label: 'Status', description: 'The review status' },
  { value: IssueTemplatePlaceholder.COUNT, label: 'Count', description: 'Times raised for this subject' },
  { value: IssueTemplatePlaceholder.RAISED, label: 'Raised', description: 'Date and time raised' },
  { value: IssueTemplatePlaceholder.SUBJECT, label: 'Subject', description: 'Endpoint, query, page or error' },
  { value: IssueTemplatePlaceholder.URL, label: 'Link', description: 'The issue page in this app' },
];

/** Same content as the default export, as a starting point */
export const DEFAULT_JIRA_TEMPLATE = {
  summary: '{{title}}',
  description: [
    '{{details}}',
    '- **Rule:** {{rule}}\n- **Severity:** {{severity}}\n- **Status:** {{status}}\n- **Count:** {{count}}\n- **Raised:** {{raised}}',
    '**Subject**\n\n```\n{{subject}}\n```',
    '**Issue:** {{url}}',
  ].join('\n\n'),
};

/** Select value for "use the platform's" */
export const PLATFORM_DEFAULT_OPTION = 'platform-default';

/** Jira's text colors */
export const JIRA_TEXT_COLORS: { label: string; value: string }[] = [
  { label: 'Red', value: '#de350b' },
  { label: 'Orange', value: '#ff991f' },
  { label: 'Green', value: '#00875a' },
  { label: 'Teal', value: '#00a3bf' },
  { label: 'Blue', value: '#0052cc' },
  { label: 'Purple', value: '#5243aa' },
  { label: 'Gray', value: '#6b778c' },
];

/** Select value for "no color" */
export const DEFAULT_TEXT_COLOR_OPTION = 'default-color';

export const TemplateBlockType = {
  PARAGRAPH: 'paragraph',
  H1: 'h1',
  H2: 'h2',
  H3: 'h3',
  QUOTE: 'quote',
  CODE: 'code',
  BULLET: 'bullet',
  NUMBER: 'number',
} as const;

export type TemplateBlockType = (typeof TemplateBlockType)[keyof typeof TemplateBlockType];

export const TEMPLATE_BLOCK_TYPE_LABEL: Record<TemplateBlockType, string> = {
  [TemplateBlockType.PARAGRAPH]: 'Text',
  [TemplateBlockType.H1]: 'Heading 1',
  [TemplateBlockType.H2]: 'Heading 2',
  [TemplateBlockType.H3]: 'Heading 3',
  [TemplateBlockType.QUOTE]: 'Quote',
  [TemplateBlockType.CODE]: 'Code block',
  [TemplateBlockType.BULLET]: 'Bulleted list',
  [TemplateBlockType.NUMBER]: 'Numbered list',
};

/** What each placeholder gives for an issue of the schema, in the export format; `url` is a path on this app */
export const ISSUE_TEMPLATE_PLACEHOLDER_EXAMPLES: Record<AnalysisSchema, Record<IssueTemplatePlaceholder, string>> = {
  [AnalysisSchema.API]: {
    [IssueTemplatePlaceholder.TITLE]: '[P95 failure] POST /api/platform/clients/{id}/utilisateurs/import',
    [IssueTemplatePlaceholder.DETAILS]: 'P95 4862.0ms exceeds threshold 1000ms over 1284 requests, 312 of them slower than 3000ms',
    [IssueTemplatePlaceholder.RULE]: 'P95 failure',
    [IssueTemplatePlaceholder.SEVERITY]: 'High',
    [IssueTemplatePlaceholder.STATUS]: 'To review',
    [IssueTemplatePlaceholder.COUNT]: '12',
    [IssueTemplatePlaceholder.RAISED]: '4 Dec 2026, 09:30',
    [IssueTemplatePlaceholder.SUBJECT]: 'POST /api/platform/clients/{id}/utilisateurs/import?format=csv&dryRun=false&notify=true',
    [IssueTemplatePlaceholder.URL]: '/analyses/0193a1f2-7c4e-7b10-9f3a-2d5e8c1b4a60/issues/0193a1f3-0d2b-7c55-8e91-6f4a3b2c1d70',
  },
  [AnalysisSchema.QUERY]: {
    [IssueTemplatePlaceholder.TITLE]: '[P95 failure] SELECT object_value',
    [IssueTemplatePlaceholder.DETAILS]: 'P95 1250.0ms exceeds threshold 500ms over 8421 executions, scanning 1.2M rows per call',
    [IssueTemplatePlaceholder.RULE]: 'P95 failure',
    [IssueTemplatePlaceholder.SEVERITY]: 'High',
    [IssueTemplatePlaceholder.STATUS]: 'To review',
    [IssueTemplatePlaceholder.COUNT]: '7',
    [IssueTemplatePlaceholder.RAISED]: '4 Dec 2026, 09:30',
    [IssueTemplatePlaceholder.SUBJECT]:
      'SELECT t0.id AS id_1, t0.value AS value_2, t0.created_at AS created_at_3, t1.id AS id_4, t1.nom AS nom_5, t2.libelle AS libelle_6 FROM object_value t0 INNER JOIN object_propriete t1 ON t0.object_propriete_id = t1.id LEFT JOIN propriete_complementaire t2 ON t2.id = t1.propriete_complementaire_id WHERE t1.entreprise_id = ? AND t0.created_at >= ? ORDER BY t0.created_at DESC LIMIT ?',
    [IssueTemplatePlaceholder.URL]: '/analyses/0193a1f2-7c4e-7b10-9f3a-2d5e8c1b4a61/issues/0193a1f3-0d2b-7c55-8e91-6f4a3b2c1d71',
  },
  [AnalysisSchema.BUG]: {
    [IssueTemplatePlaceholder.TITLE]: '[Frequent error] ErrorException - src/Controller/entreprise/EntrepriseController.php:199',
    [IssueTemplatePlaceholder.DETAILS]:
      'Raised 628 times: fopen(/srv/websites/app_preprod/var/cache/prod/pools/system/cnfxUdYRum/NpbR6pKs): Failed to open stream: Permission denied',
    [IssueTemplatePlaceholder.RULE]: 'Frequent error',
    [IssueTemplatePlaceholder.SEVERITY]: 'Medium',
    [IssueTemplatePlaceholder.STATUS]: 'To review',
    [IssueTemplatePlaceholder.COUNT]: '628',
    [IssueTemplatePlaceholder.RAISED]: '4 Dec 2026, 09:30',
    [IssueTemplatePlaceholder.SUBJECT]: 'ErrorException at src/Controller/entreprise/EntrepriseController.php:199',
    [IssueTemplatePlaceholder.URL]: '/analyses/0193a1f2-7c4e-7b10-9f3a-2d5e8c1b4a62/issues/0193a1f3-0d2b-7c55-8e91-6f4a3b2c1d72',
  },
  [AnalysisSchema.FRONTEND]: {
    [IssueTemplatePlaceholder.TITLE]: '[Slow page] /synthese/:id?',
    [IssueTemplatePlaceholder.DETAILS]: 'P95 load 27137.5ms exceeds threshold 5000ms',
    [IssueTemplatePlaceholder.RULE]: 'Slow page',
    [IssueTemplatePlaceholder.SEVERITY]: 'Medium',
    [IssueTemplatePlaceholder.STATUS]: 'To review',
    [IssueTemplatePlaceholder.COUNT]: '8',
    [IssueTemplatePlaceholder.RAISED]: '4 Dec 2026, 09:30',
    [IssueTemplatePlaceholder.SUBJECT]: '[page-load][route] /synthese/:id?',
    [IssueTemplatePlaceholder.URL]: '/analyses/0193a1f2-7c4e-7b10-9f3a-2d5e8c1b4a63/issues/0193a1f3-0d2b-7c55-8e91-6f4a3b2c1d73',
  },
  [AnalysisSchema.N_PLUS_ONE]: {
    [IssueTemplatePlaceholder.TITLE]: '[Heavy N+1 query] INSERT permission',
    [IssueTemplatePlaceholder.DETAILS]: 'Ran 243 times in one request of POST /api/platform/clients, above 100',
    [IssueTemplatePlaceholder.RULE]: 'Heavy N+1 query',
    [IssueTemplatePlaceholder.SEVERITY]: 'High',
    [IssueTemplatePlaceholder.STATUS]: 'To review',
    [IssueTemplatePlaceholder.COUNT]: '14',
    [IssueTemplatePlaceholder.RAISED]: '4 Dec 2026, 09:30',
    [IssueTemplatePlaceholder.SUBJECT]:
      'INSERT INTO permission (resource, entreprise_id, logiciel_id, menu_item_id, workflow_id, tableau_id, category_document_id, pdf_model_id, gamme_model_id, tableau_edition_id, data_model_id, localisation_id, filter_id) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
    [IssueTemplatePlaceholder.URL]: '/analyses/0193a1f2-7c4e-7b10-9f3a-2d5e8c1b4a64/issues/0193a1f3-0d2b-7c55-8e91-6f4a3b2c1d74',
  },
};

export const AUTO_SAVE_DELAY_MS = 800;
