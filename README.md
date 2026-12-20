# CollabSpace

A real-time collaborative workspace (mini Notion) with AI-powered semantic search over your documents.

> 🚧 **Work in progress.** Built step by step as a learning project. See [Roadmap](#roadmap) and [NOTES.md](./NOTES.md).

## Planned Features
- User auth and workspaces with role-based access
- Rich-text documents with **real-time collaborative editing** (CRDTs)
- Live presence (who's online, cursors)
- Caching, rate limiting and background jobs
- **"Ask your workspace"**: semantic search + RAG over your docs

## Tech Stack
| Layer | Tech |
|---|---|
| Frontend | Next.js, TypeScript, Tailwind CSS |
| API | Node.js, Express, Java, migrating to TypeScript [Script, Prisma, Zod |
| Database | PostgreSQL (+ pgvector) |
| Cache / Queue | Redis, BullMQ |
| ML Service | Python, FastAPI, sentence-transformers |
| DevOps | Docker, GitHub Actions |

## Repository Structure (planned)
```
collabspace/
├── apps/
│   ├── api/        # Node + Express + TypeScript backend
│   └── web/        # Next.js frontend
├── services/
│   └── ml/         # FastAPI embeddings / RAG service
├── NOTES.md        # Learning log and design decisions
└── README.md
```

## Roadmap
- [ ] **M1** Core API: auth, workspaces, documents CRUD
- [ ] **M2** Frontend + first deployment
- [ ] **M3** Real-time collaboration (WebSockets + Yjs)
- [ ] **M4** Caching, rate limiting, background jobs
- [ ] **M5** AI layer: semantic search + RAG with evaluation
- [ ] **M6** Testing, CI/CD, observability

## Getting Started
_Setup instructions will be added as each service is built._
