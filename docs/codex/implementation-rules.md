# Codex Implementation Rules

## Authority and work style

Active rules, 2026-10-10. Build a **Hybrid Personal Engineering Website** according to `docs/strategy/positioning.md`. Latest user instructions take precedence. These active documents supersede conflicting historical job-search, recruiter-first, target-role, CV-driven, and ongoing-course requirements.

Read the strategy, visual direction, project brief, site map, build order, current state, and next task before relevant changes. Work in small milestones with explicit scope. Preserve useful history; label superseded instructions rather than treating them as current tasks.

## Milestone 1 boundaries — historical

Modify only the eight requested documentation files. Do not change Vue components, application behavior, structured JSON, dependencies, framework, routes, experiments, or deployment. Do not commit or push automatically. A future roadmap item is not authorization to implement it in this milestone.

## Factual content

* Current role: AI Software Engineer, Agorando Technologies GmbH, since August 2026.
* WBS CODING SCHOOL, AI Agents & Automations: completed July 2026.
* Preserve previous professional history, including Flowplace, LeanERA, and ARI Motors.
* Use user-confirmed facts and traceable project evidence. Older repo copy and CV claims may be stale; repeated claims are not independent verification.
* Do not infer employer technologies, ownership, business impact, user counts, credentials, course start dates, or availability for work.
* Record unresolved facts as **Requires confirmation** in internal planning. Omit unsupported public assertions; do not display invented filler.
* Keep translations factually equivalent and follow `docs/i18n-content.md`. Preserve content contracts until consumers can be changed together in an authorized task.

## Confidentiality

Agorando may be described using only the confirmed high-level role and work areas: software engineering, internal business tools, enterprise system integrations, automation, AI-related workflows, requirements analysis, and operational process improvements.

Do not publish or invent private project details, source code, internal architecture, operational metrics, employee data, credentials, customer information, or confidential business figures. Apply this to public copy, assets, metadata, assistant knowledge, prompts, and downloadable documents. Server-side data is still potentially public if the assistant can answer from it.

More detailed employer material requires confirmation of factual accuracy and public disclosure suitability. Do not place private details into a public repository as confirmation placeholders. Preserve existing personal-information boundaries; expanded personal storytelling requires confirmed publishable material.

## Presentation

Show work and engineering thinking through context, problems, contribution, approach, trade-offs, outcomes, and limitations. Keep AI important without making it the entire identity. Use a restrained personal voice and simple contact links. Do not prescribe recruiter snapshots, candidate evaluation, target-role promotion, hiring CTAs, or active-job-search messaging.

Follow the Milestone 4A design specification in `docs/design/visual-direction.md` and `docs/design/design-system.md`; it supersedes the earlier document-like/editorial visual prescription. Evolve shared primitives incrementally within the authorized milestone. Avoid generic SaaS landing pages, decorative AI imagery, large badge collections, flashy motion, and promotional panels. Notes are optional until meaningful content exists.

## Existing code and routes

Preserve Nuxt/Vue/TypeScript, Tailwind, i18n, color mode, Nitro server routes, and existing prerendering. No new app, framework migration, dependencies, providers, deployment changes, or route deletion without explicit task scope.

Keep legacy case-study mappings intact; see `docs/product/site-map.md`. Keep experiments interactive, including Security Playground. Do not remove a useful project merely because its subject relates to jobs or recruiting.

For future authorized changes, prefer small readable typed components, shared layout primitives, existing data sources, and accessible semantic HTML. Avoid unrelated refactors and duplicated facts. Preserve keyboard navigation, focus visibility, contrast, mobile usability, reduced motion, and clear loading/error states.

## Assistant

Preserve `/ask-igal` and its implementation. Review its purpose as project/knowledge exploration, with sourced answers and explicit unknown handling. Do not rebuild an already implemented feature from historical MVP instructions.

Use only approved public knowledge. Do not invent facts, disclose private context, impersonate Igal, promise hiring outcomes, or perform external actions such as sending messages or scheduling. Keep keys server-side and preserve safe unavailable-provider behavior. No new RAG infrastructure, MCP, autonomous actions, or providers are required for this repositioning.

Recruiter prompts, role-fit data, compensation behavior, personal knowledge visibility, and CV actions need coordinated review across consumers before changing contracts. They are legacy surfaces, not current strategic requirements.

## Verification and handoff

For documentation-only changes, review the full diff for contradictions, check links/paths and whitespace, and verify only intended Markdown files changed. Do not claim an application build was run if it was not.

For later content/code changes, validate changed data and its consumers, run appropriate existing checks/build, and report blockers. Preserve previously recorded checks as historical evidence, not verification of new changes. Update current state and next task after meaningful work. Do not automatically commit or push.
