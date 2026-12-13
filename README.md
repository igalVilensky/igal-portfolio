# Igal Vilensky's Portfolio

**Creative Technologist & Problem Solver**  
by Igal Vilensky

The gateway at / opens Classic Portfolio, Special Portfolio, Arrival Lab and
Tree of Life directly. Classic presents professional work, case studies and
interactive tools. Special uses spatial navigation to present related content.
Original Arrival Lab and the linked Tree of Life / Inner World are independent
playable 3D experiments. See the [project overview](docs/codex/project-brief.md).

Ask Igal explores portfolio knowledge. World entities share the Portfolio Agent
API with their own answer boundaries. The Architect Simulator and AI Compliance
Compass use a separate Groq chat endpoint.

## Stack and organization

Nuxt 4, Vue 3 and TypeScript with Tailwind CSS, Nuxt i18n, color mode and Three.js.
`app/` contains pages, layouts, components and world modules. `content/` contains
portfolio records. `shared/` holds answer policies used by Nitro in `server/api/`.
See the [technical architecture](docs/codex/current-state.md).

English is the unprefixed default. German and Russian use /de and /ru.
Follow the [localization contract](docs/i18n-content.md) when editing copy.

## Development and verification

    npm ci
    npm run dev

Open http://localhost:3000 or the port printed by Nuxt. Set `GROQ_API_KEY` in
the ignored local `.env` for live AI testing.

    node --test $(find app shared -name '*.test.mjs' -type f | sort)
    npm run lint:i18n
    npm run lint:i18n:public
    npm run build
    npm run preview

Run Node suites directly. See [known verification issues](docs/codex/current-state.md#verification)
for existing failures. Static output from `npm run generate` cannot serve Nitro APIs.

## Deployment

The repo uses Nuxt/Nitro server output with selective prerendering and Vercel
support. M1.1 verified the Vercel artifact and both endpoints locally. The hosted
deployment, its environment settings and canonical production domain remain
unverified. See [AI backend and deployment](docs/AI_BACKEND_AND_DEPLOYMENT.md).

## Contact

- [Email](mailto:vilenskyigal@gmail.com)
- [LinkedIn](https://www.linkedin.com/in/igal-vilensky/)
- [GitHub](https://github.com/igalVilensky)
