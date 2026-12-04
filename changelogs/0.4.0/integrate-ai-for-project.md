x`# Integrate AI for project

## Currently

- The app has no AI / LLM integration: no API module, package or env ([env.schema.ts](../../packages/config/src/env.schema.ts)) talks to an AI provider or stores its key.
- Issues are found only by fixed rules ([rules module](../../apps/api/src/modules/rules/)) over analysis results; the reader gets the rule `description`, subject and count, but nothing explains the root cause or how to fix it.
- Long subjects (SQL, error groups, stack traces) are shown as raw text ([SubjectContent](../../apps/web/src/shared/components/subject-content.tsx)); the user has to read and interpret them alone.
- Jira tickets ([platforms module](../../apps/api/src/modules/platforms/)) are built from fixed templates (`PlatformTemplate`); title and description are not tailored to the issue.
- Third-party connections exist only for Jira (`PlatformType.JIRA`, `PlatformFeature.ISSUE_CREATE` in [platform.constants.ts](../../packages/constants/src/platform.constants.ts)); the encrypted token storage (`SECRET_KEY`, [secret.ts](../../apps/api/src/common/crypto/secret.ts)) could be reused for an AI provider key.
- No `Permission` ([permission.constants.ts](../../packages/constants/src/permission.constants.ts)) covers AI usage, and there is no limit / tracking of AI cost.

## Acceptance Criteria

- [x] Install library `copilotkit`
- [x] Add gateway for `copilotkit`
- [x] The `copilotkit` using gemini with api key
- [x] Integrate `copilotkit` to `template-editor` with custom chat

## Solutions

- [x] Libraries (CopilotKit v2 API): `@copilotkit/runtime` `1.91.0` in the API, `@copilotkit/react-core` `1.91.0` (headless hooks, no CopilotKit UI) in web
- [x] Env: optional `GEMINI_API_KEY` and `GEMINI_MODEL` (default `gemini-3.5-flash`) ([env.schema.ts](../../packages/config/src/env.schema.ts), [.env.example](../../apps/api/.env.example), [docker-compose.prod.yml](../../docker-compose.prod.yml), [DEPLOY.md](../../DEPLOY.md)); AI is off without it
- [x] `@tomato/constants`: `AiAgent` (`template-editor`), error codes `AI_NOT_CONFIGURED`, `AI_REQUEST_FAILED`
- [x] API [ai module](../../apps/api/src/modules/ai/): gateway `ALL /rest/ai/copilotkit/*` (`manager:platform`, session auth like every route) passed to the CopilotKit Express handler; `CopilotRuntime` with a `BuiltInAgent` per `AiAgent` on `google/<GEMINI_MODEL>` + the key; `422 AI_NOT_CONFIGURED` without the key
- [x] Web: [AiProvider](../../apps/web/src/shared/components/ai-provider.tsx) (`CopilotKitProvider`, runtime URL `AI_RUNTIME_URL` in [api-client.ts](../../apps/web/src/shared/lib/api-client.ts)), mounted only while the AI bar is open
- [x] [template-ai-bar.tsx](../../apps/web/src/modules/platforms/components/template-ai-bar.tsx) custom chat: sends the prompt with `useAgent` + `copilotkit.runAgent`; the template (Markdown) and placeholders go as agent context; the `replaceTemplate` frontend tool imports the new Markdown into the editor (undo with Ctrl+Z); the status pill shows `Thinking…`, the last reply, or the error
- [x] Docs: [platforms.md](../../docs/platforms.md)
- Risks: text colors are lost when AI rewrites (Markdown has none); `@ag-ui/client` is installed twice (zod 3 / 4 peers), hence one cast in the AI bar
