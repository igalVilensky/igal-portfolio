# Build Order

## Scope and historical continuity

Historical roadmap and deferred proposals, 2026-10-10, for the **Hybrid Personal Engineering Website**. Milestone numbering restarts for this repositioning. The original documentation/content foundation, visual simplification, case-study redesigns, interactive labs, and assistant work remain completed history in `docs/codex/milestone-history.md`; this roadmap does not ask to rebuild them.

Each milestone is a separate bounded task. Future milestones are proposals, not authorization to implement them during documentation work.

## Current milestone sequence — updated after 4A

Milestones 1, 2, 3 and the additional 3.1 localization audit are completed; see `../codex/milestone-history.md` for delivered scope and verification. The sections below preserve the original roadmap intent rather than current next-task instructions.

**4A — Design system and visual direction specification: completed, documentation only.** The active visual specification is in `../design/visual-direction.md`, `../design/design-system.md` and `../design/page-blueprints.md`.

**4B — Original homepage and global visual system proposal.** Apply semantic theme tokens, typography, shared shell/component foundations and homepage composition. The historical scope and acceptance are in the [archived review plans](../codex/milestone-history.md#archived-review-plans). Work, case-study and assistant page composition remain deferred.

The former Milestone 4 assistant-purpose/public-knowledge review below remains a separate deferred task. It is neither completed by the design specification nor included in 4B. Subsequent milestone numbering can be assigned when those tasks are authorized.

## 1. Strategic repositioning — documentation only

Update the eight strategy/design/product/Codex documents. Establish the current Agorando role, July 2026 WBS completion, confidentiality rules, proposed architecture, content backlog, and next task. Preserve implementation history and distinguish current code from intended direction.

Exit: consistent documentation; no application, JSON, dependency, route, or deployment changes.

## 2. Factual content modernization — completed

Correct the structured profile and experience, professional narrative, and directly dependent factual FAQ/role-fit statements. Add the confirmed current role and completed education, and replace asserted job availability with neutral contact language. Keep existing schemas and consumers working; inventory incompatible legacy fields rather than performing a broad migration.

See the [implementation history](../codex/milestone-history.md) for scope and checks. Do not redesign pages, rename assistant questions, or rewrite every project.

Exit: accurate core facts in the bounded content sources, preserved history, valid data, working build, and a clear list of stale hardcoded public surfaces still needing work.

## 3. Public copy consistency

Update Home, About, Contact, Education, and AI page copy, locale strings, SEO descriptions, and directly related labels to consume or accurately reflect the modernized facts. Review CV/certificate assets and README claims without inventing replacement documents. Keep layouts and routes stable.

Exit: no outdated current-course or job-seeking claims on reviewed public surfaces in supported locales; ordinary links still work. Trace duplicate locale directories before editing and keep translations factually equivalent.

## Former 4. Assistant purpose and knowledge review — deferred

Reposition the existing `/ask-igal` experience as project/knowledge exploration. Coordinate suggested prompts, FAQ/role-fit compatibility, public knowledge, the Nitro server, localized copy, and fallback behavior. Review compensation answers, personal-data visibility, and CV emphasis against the new purpose. Decide name and placement here; preserve the implementation and existing provider.

Exit: useful work-oriented questions, accurate source-grounded answers or explicit unknowns, no confidential employer context, and checked development/production behavior without adding providers or agent actions.

## 5. Information architecture and selected work

Apply agreed navigation and homepage composition in a focused pass. Decide how AI, assistant, and Contact fit the proposed architecture while preserving routes and experiments. Then scope case-study additions separately, starting with the previously planned OpenMe and Decision Matrix AI pages if sufficient evidence exists.

Exit: clear paths to professional work and independent projects, documented decisions/trade-offs where evidence exists, no unsupported metrics or invented employer case studies.

## 6. Notes and final quality review — content dependent

Launch Notes only with meaningful authored material. Confirm selected personal context for About. Check accessibility, mobile interaction, links, localized metadata, and consistency as relevant to implemented changes. Preserve interactive experiments and restrained visual design.

Exit: a coherent, useful personal engineering site. Notes may remain deferred; publishing filler is not a completion requirement.

## Prioritization rule

Fix factual inaccuracies before changing presentation, assistant purpose, or adding pages. Preserve useful engineering work and historical facts. More detailed Agorando material requires confirmation of accuracy and suitability for public disclosure; it is not a prerequisite for any milestone.
