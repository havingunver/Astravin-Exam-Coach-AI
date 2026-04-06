# Workspace

## Overview

pnpm workspace monorepo using TypeScript. Each package manages its own dependencies.

## Stack

- **Monorepo tool**: pnpm workspaces
- **Node.js version**: 24
- **Package manager**: pnpm
- **TypeScript version**: 5.9
- **API framework**: Express 5
- **Database**: PostgreSQL + Drizzle ORM
- **Validation**: Zod (`zod/v4`), `drizzle-zod`
- **API codegen**: Orval (from OpenAPI spec)
- **Build**: esbuild (CJS bundle)
- **AI**: OpenAI via Replit AI Integrations (`@workspace/integrations-openai-ai-server`)

## Project: Sınav Koçu

AI-powered personal coaching platform for Turkish university exam (YKS/LGS) students.

### Features
- **Dashboard**: Daily study progress, weekly chart, weak topics, active plan summary, AI coach quick message
- **Subjects & Topics**: Subject/topic management with mastery levels (0=not started, 1=weak, 2=medium, 3=mastered)
- **Study Plans**: Create and manage study plans with day-by-day tasks
- **Study Sessions**: Log and track study sessions with mood tracking
- **AI Coach**: Turkish-language AI coach with sentiment-aware responses (motivational/analytical/encouraging/warning)
- **Settings**: Student profile, exam info, daily goal

### Artifacts
- `artifacts/sinav-kocu` — React + Vite frontend (previewPath: `/`)
- `artifacts/api-server` — Express 5 API backend (previewPath: `/api`)

### Key Files
- `lib/api-spec/openapi.yaml` — OpenAPI contract
- `lib/db/src/schema/` — Drizzle schema (students, subjects, topics, study_plans, study_tasks, study_sessions, coach_messages)
- `artifacts/api-server/src/routes/` — API routes (students, subjects, study_plans, sessions, coach, dashboard)

## Key Commands

- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- `pnpm --filter @workspace/api-server run dev` — run API server locally

See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details.
