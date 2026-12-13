# AI backend and deployment

## Native request flow

| Endpoint | Consumers | Behavior |
| --- | --- | --- |
| POST /api/portfolioAgent | `app/pages/ask-igal.vue` and world encounters through `app/arrival-lab/conversation.ts`, using `app/composables/usePortfolioAgent.ts` | `server/api/portfolioAgent.post.ts` validates the request, selects the portfolio or entity policy, and returns a structured answer with status, confidence and applicable sources/actions. |
| POST /api/groqChat | Architect Simulator and AI Compliance Compass through `app/composables/useGroqChat.ts` | `server/api/groqChat.post.ts` builds a prompt from tool input, calls Groq and returns a line-limited reply. The handler returns errors for missing configuration or upstream failures. Tool-level error handling belongs to the individual consumers. |

Both handlers use Groq’s chat completions API with `openai/gpt-oss-120b` and read
`GROQ_API_KEY` server-side at request time. Keep credentials out of client
configuration, source, logs and documentation.

## Knowledge and answer boundaries

The portfolio handler imports canonical records from `content/` directly.
Profile, projects, experience, skills, FAQ, role-fit and agent knowledge feed
in-process keyword retrieval and source selection. Source labels are localized.
The handler limits conversation history and constrains returned sources and
actions to known records. Some role, compensation, personal and family intents
have explicit server-side rules. Preserve existing disclosure boundaries and
approved public facts. The guide is instructed to avoid browsing, inventing
facts, impersonating Igal or performing external actions.

- **Portfolio Agent without an entity ID** handles deterministic policy answers
  and clarification before retrieval. With no matching knowledge it returns an
  unknown answer. With matches and a missing key, invalid model output or
  provider failure, it constructs a fallback from the retrieved knowledge.
- **World Ask Igal** uses entity ID `ask-igal`, filters retrieved material to
  public portfolio knowledge and uses the deterministic answer in
  `shared/ask-igal.js` when the model path is unavailable.
- **Other world entities** resolve through `shared/world-entities.js`.
  `shared/family-knowledge.js` supplies approved deterministic facts.
  Entity-specific context and family restrictions limit responses. When a
  provider-dependent answer cannot run, the handler returns 503 for missing
  configuration or 502 for provider failure, and the encounter UI handles it.

These are answer and retrieval rules at the application layer. Keep employer
confidentiality and personal-data handling aligned with the
[content rules](codex/implementation-rules.md).

## Build and hosting

Use the [README commands](../README.md#development-and-verification) for
development and standard local production preview. Set `GROQ_API_KEY` in the
ignored local .env for development and in the server process environment when
running compiled output. Use the same relative API paths and request contracts
in both builds.

On Vercel use the Nuxt framework preset, with the default output settings.
Use `npm run build` if a custom build command is required. A static output
override would omit the server handlers. To generate the Vercel artifact locally,
run `NITRO_PRESET=vercel npm run build` and inspect `.vercel/output/` for the
Nitro function and static assets. `nuxt.config.ts` explicitly prerenders selected
spatial routes and the English Design Lab page. Set `GROQ_API_KEY` in Vercel
Production and in Preview if that environment needs live AI.

M1.1 removed the legacy Netlify Functions and direct Netlify dependencies.
Netlify packages may still appear transitively in the lockfile. The configured i18n base URL and existing contact/knowledge data still reference
the legacy Netlify hostname. The live Vercel site, production environment
settings and canonical domain have yet to be verified. Confirm those settings
before documenting a production URL or updating existing URL references.

## Verification and troubleshooting

Run applicable Node suites for entity policies and knowledge. For HTTP smoke
tests, send an empty question to Portfolio Agent to check validation, an
approved deterministic question to check offline behavior, and a
provider-dependent query through each route. For a live check, confirm an
upstream success and an accepted model response using server diagnostics or
test instrumentation that avoids recording prompts, secrets and private data.
A successful local answer or mocked response verifies only its own path.
`scripts/test-portfolio-agent.mjs` is an in-process handler helper for Node
tests. Use HTTP checks for the compiled or deployed runtime.

M1.1 obtained live Groq responses from both endpoints in development and from
the compiled Vercel artifact run locally. Recheck hosted routing and function
environment if a deployment returns a missing route or unavailable provider
error. If Portfolio Agent returns a successful fallback, verify upstream
execution separately. The [current architecture](codex/current-state.md#verification)
records the baseline test failures.
