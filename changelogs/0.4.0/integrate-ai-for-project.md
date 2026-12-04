x`# Integrate AI for project

## Currently

- The app has no AI / LLM integration: no API module, package or env ([env.schema.ts](../../packages/config/src/env.schema.ts)) talks to an AI provider or stores its key.
- Issues are found only by fixed rules ([rules module](../../apps/api/src/modules/rules/)) over analysis results; the reader gets the rule `description`, subject and count, but nothing explains the root cause or how to fix it.
- Long subjects (SQL, error groups, stack traces) are shown as raw text ([SubjectContent](../../apps/web/src/shared/components/subject-content.tsx)); the user has to read and interpret them alone.
- Jira tickets ([platforms module](../../apps/api/src/modules/platforms/)) are built from fixed templates (`PlatformTemplate`); title and description are not tailored to the issue.
- Third-party connections exist only for Jira (`PlatformType.JIRA`, `PlatformFeature.ISSUE_CREATE` in [platform.constants.ts](../../packages/constants/src/platform.constants.ts)); the encrypted token storage (`SECRET_KEY`, [secret.ts](../../apps/api/src/common/crypto/secret.ts)) could be reused for an AI provider key.
- No `Permission` ([permission.constants.ts](../../packages/constants/src/permission.constants.ts)) covers AI usage, and there is no limit / tracking of AI cost.

## Acceptance Criteria

- [ ] Install library `copilotkit`
- [ ] Add gateway for `copilotkit`
- [ ] The `copilotkit` using gemini with api key
- [ ] Integrate `copilotkit` to `template-editor` with custom chat
- [ ]

## Solutions

- [ ]
- [ ]
- [ ]
