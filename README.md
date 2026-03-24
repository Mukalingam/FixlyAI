<p align="center">
  <img src="public/logo.svg" alt="Fixly AI" width="64" height="64" />
</p>

<h1 align="center">Fixly AI</h1>

<p align="center">
  <strong>Smart IT, Fixed Fast.</strong><br/>
  AI-powered IT Service Management platform that automates ticket classification, resolution, and team performance analytics.
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Next.js-16-black?logo=nextdotjs" alt="Next.js" />
  <img src="https://img.shields.io/badge/React-19-blue?logo=react" alt="React" />
  <img src="https://img.shields.io/badge/Tailwind_CSS-4-38bdf8?logo=tailwindcss" alt="Tailwind" />
  <img src="https://img.shields.io/badge/Supabase-PostgreSQL-3fcf8e?logo=supabase" alt="Supabase" />
  <img src="https://img.shields.io/badge/Claude_AI-Anthropic-d97706?logo=anthropic" alt="Claude AI" />
  <img src="https://img.shields.io/badge/Docker-Ready-2496ED?logo=docker" alt="Docker" />
</p>

---

## What is Fixly AI?

Fixly AI is an **AI-powered middleware** that sits between your ticketing systems (Freshdesk, Zendesk, Jira, ServiceNow) and your IT support team. It automates the manual, repetitive parts of IT support — so your team can focus on solving problems, not sorting them.

### Key Capabilities

- **AI Ticket Classification** — Automatic priority, category, and routing for every incoming ticket
- **AI Resolution Agents** — Autonomous agents that diagnose issues and generate step-by-step resolutions
- **AI Assignment Agent** — Smart workload-based routing that matches tickets to the right agent
- **AI Response Agent** — Drafts professional, context-aware customer replies
- **Root Cause Analysis** — Correlates incidents across your ticket history to find systemic issues
- **Pattern Detection** — Surfaces trending issues, anomalies, and predictive insights
- **Employee Chatbot** — Self-service Q&A for employees to resolve issues without opening a ticket
- **Knowledge Base Generator** — Automatically creates documentation from resolved tickets
- **Agent Performance Dashboard** — Leaderboards, workload distribution, resolution rates, and KPIs
- **Role-Based Access Control** — Owner, Admin, Manager, Agent, and Viewer roles with feature-level permissions

---

## Tech Stack

| Layer | Technology |
|-------|-----------|
| **Framework** | Next.js 16 (App Router) |
| **Frontend** | React 19, Tailwind CSS 4, Recharts, Lucide Icons |
| **Backend** | Next.js API Routes (`/api/v1/*`) |
| **AI Engine** | Anthropic Claude API (claude-sonnet-4-5-20250514) |
| **Database** | Supabase (PostgreSQL + pgvector for embeddings) |
| **Auth** | Supabase Auth with RBAC (5 roles) |
| **State** | Zustand |
| **Deployment** | Docker → AWS ECR → EC2 |

---

## Project Structure

```
src/
├── app/
│   ├── (auth)/              # Login, Signup pages
│   ├── (dashboard)/         # Protected app pages
│   │   ├── dashboard/       # Admin KPI dashboard
│   │   ├── tickets/         # AI Ticket Classifier
│   │   ├── chatbot/         # Employee self-service chat
│   │   ├── agents/          # AI Agent deployment
│   │   ├── analytics/       # Predictive analytics
│   │   ├── ai-insights/     # RCA & pattern detection
│   │   ├── knowledge-base/  # Auto-generated KB
│   │   ├── integrations/    # Ticketing system connections
│   │   ├── settings/        # Org, AI config, team management
│   │   └── profile/         # User profile
│   ├── (marketing)/         # Public marketing pages
│   │   ├── features/
│   │   ├── how-it-works/
│   │   ├── pricing/
│   │   └── integrations-info/
│   └── api/v1/              # API routes
│       ├── auth/            # Signup, login, members, permissions
│       ├── tickets/         # Classify, assign, RCA, patterns
│       ├── agents/          # Resolution, assignment suggestions
│       ├── chat/            # Conversations, messages
│       ├── freshdesk/       # Sync, reply, agents, seed
│       ├── zendesk/         # Sync, reply, agents
│       ├── jira/            # Sync, reply
│       ├── servicenow/      # Sync, reply
│       ├── kb/              # Generate articles
│       ├── analytics/       # Dashboard data
│       ├── integrations/    # Connection management
│       ├── webhooks/        # Freshdesk, Zendesk webhooks
│       └── setup/           # Org onboarding
├── components/
│   ├── ui/                  # Reusable UI primitives
│   ├── layout/              # Sidebar, Header
│   ├── dashboard/           # Dashboard-specific components
│   ├── tickets/             # Ticket table, detail panel
│   └── chat/                # Chat interface
├── lib/
│   ├── supabase/            # Client & server Supabase helpers
│   ├── anthropic.ts         # Claude AI client
│   └── utils.ts             # Utility functions
└── types/
    └── database.ts          # Supabase schema types
```

---

## Getting Started

### Prerequisites

- Node.js 20+
- npm or yarn
- Supabase project (for database & auth)
- Anthropic API key (for AI features)

### 1. Clone the Repository

```bash
git clone https://github.com/Mukalingam/FixlyAI.git
cd FixlyAI
```

### 2. Install Dependencies

```bash
npm install
```

### 3. Environment Variables

Create a `.env.local` file in the project root:

```env
# Supabase
NEXT_PUBLIC_SUPABASE_URL=your_supabase_project_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
SUPABASE_SERVICE_ROLE_KEY=your_supabase_service_role_key

# Anthropic AI
ANTHROPIC_API_KEY=your_anthropic_api_key

# App
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

### 4. Database Setup

Run the migration script in your Supabase SQL Editor:

```
supabase/migrations/001_initial_schema.sql
```

### 5. Run the Development Server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) to see the app.

---

## Docker Deployment

### Build

```bash
docker build \
  --build-arg NEXT_PUBLIC_SUPABASE_URL=your_url \
  --build-arg NEXT_PUBLIC_SUPABASE_ANON_KEY=your_key \
  --build-arg NEXT_PUBLIC_APP_URL=your_app_url \
  -t fixly-ai:latest .
```

### Run

```bash
docker run -d \
  --name fixly-ai \
  --restart unless-stopped \
  -p 80:3000 \
  -e SUPABASE_SERVICE_ROLE_KEY=your_key \
  -e ANTHROPIC_API_KEY=your_key \
  fixly-ai:latest
```

---

## Integrations

| Platform | Status |
|----------|--------|
| Freshdesk | Supported |
| Zendesk | Supported |
| Jira Service Management | Supported |
| ServiceNow | Supported |
| ConnectWise | Coming Soon |

---

## AI Agents

Fixly ships with four autonomous AI agents:

| Agent | Purpose |
|-------|---------|
| **Resolution Agent** | Diagnoses issues and generates step-by-step fix instructions |
| **Triage Agent** | Auto-classifies and routes tickets on arrival |
| **Response Agent** | Drafts professional customer-facing replies |
| **Assignment Agent** | Analyses workload and suggests optimal ticket assignments |

All agents use Anthropic Claude and can send responses directly back to the source ticketing system.

---

## Security

- Supabase Row-Level Security (RLS) with 34 policies
- Role-based access control (Owner / Admin / Manager / Agent / Viewer)
- Feature-level permissions per user
- Data encrypted in transit (TLS 1.2+) and at rest
- AI processing is stateless — data is never stored or used for model training
- Agent isolation — support agents only see their assigned tickets

---

## License

This project is proprietary. All rights reserved.

---

<p align="center">
  <strong>Fixly AI</strong> — Smart IT, Fixed Fast.<br/>
  Built with Next.js, React, Supabase, and Anthropic Claude.<br/><br/>
  Made by <strong>Muka Lingam</strong>
</p>
