# Fixly AI — Feature Overview

> **Smart IT, Fixed Fast.** AI-powered ITSM platform that sits between your ticketing systems and IT teams to classify, resolve, and learn from every ticket.

---

## 1. Unified Dashboard

- Welcome greeting with real-time date
- Four KPI stat cards aggregated across all connected integrations:
  - **Total Tickets** | **Open** | **Pending** | **Resolved**
- **Live Activity Stream** — shows the 10 most recent tickets across all sources, sorted by creation date, with status icons, priority badges, and relative timestamps
- Auto-syncs data from Freshdesk, Zendesk, Jira, and ServiceNow simultaneously

---

## 2. AI-Powered Ticket Classifier

- Unified ticket view pulling from every connected platform into a single table
- **Smart Filtering** — filter by status (Open / Pending / Resolved / Closed), priority (P1–P4), and source (Freshdesk, Zendesk, Jira, ServiceNow, Email, Chat)
- Paginated list (10 per page) with bulk selection
- Expandable ticket detail panel
- **AI Classification** powered by Claude:
  - Category assignment (Hardware, Software, Network, Access, Email, Security, Database, Cloud, Other)
  - Priority scoring (P1 Critical → P4 Low) with confidence percentage and reasoning
  - Sentiment detection (Frustrated, Neutral, Urgent, Positive)
  - Duplicate detection across sources
  - Auto-routing suggestion (Desktop Support, Network Team, Security Team, Cloud Ops, Application Support, General IT)
  - Resolution time estimation

---

## 3. AI Chatbot

- Persistent conversation history — create, continue, and delete conversations
- Auto-generated conversation titles from the first user message
- **Context-aware responses** — the chatbot analyzes real ticket data from connected integrations to answer questions
- Capabilities include:
  - IT troubleshooting guidance (VPN, passwords, software, network)
  - Ticket analytics and reporting
  - Pattern analysis from live ticket data
  - Knowledge base article suggestions
- Message feedback system (thumbs up / thumbs down)

---

## 4. Autonomous AI Agents

Three specialized agents that can run on individual tickets or in batch:

| Agent | Purpose |
|-------|---------|
| **Resolution Agent** | Analyzes tickets, identifies root causes, generates step-by-step resolution instructions with confidence scores |
| **Triage Agent** | Auto-classifies, routes to the correct team, assesses urgency and business impact, flags security concerns |
| **Response Agent** | Drafts professional, empathetic customer responses with clear next steps and realistic expectations |

- Toggle each agent on/off independently
- **Ticket scope options**: selected tickets, all open, or all unresolved
- **Action options on results**: Send Response (to integration), Save as Draft, Skip, or Retry
- Confidence badges (High / Medium / Low) on every result

---

## 5. AI Insights

Two analysis modes, each powered by Claude analyzing your full ticket corpus:

### Root Cause Analysis (RCA)
- Identifies underlying root causes across all tickets
- Groups affected tickets per cause
- Severity rating (Critical / High / Medium / Low)
- Category tagging (Infrastructure, Software, Process, Human Error, External)
- Actionable recommendations with priority levels (Immediate / Short-term / Long-term) and expected impact

### Pattern Detection
- **IT Health Score** (0–100) with assessment summary
- Trending issues with direction indicators (rising / stable / declining)
- Anomaly detection (spikes, unusual patterns, outliers)
- **Predictive insights** — forecasts with confidence levels, reasoning, and proactive action recommendations

---

## 6. Predictive Analytics Dashboard

- **Time range selector**: Today, 7 days, 30 days, 90 days, YTD
- AI query interface — ask natural-language questions about your data
- KPI cards:
  - **MTTR** (Mean Time To Resolve) with smart formatting
  - **Resolution Rate** (%)
  - **Total Volume**
  - **Currently Open**
- Interactive charts:
  - Ticket Volume Over Time (area chart)
  - Status Distribution (donut chart)
  - Priority Distribution (bar chart)
  - Category Breakdown (horizontal bar chart, top 10)
- Data aggregated and filtered from all connected integrations

---

## 7. Knowledge Base Generator

- **Auto-generate** KB articles from support tickets using AI
- Search articles by title, category, or content
- Expandable article view with full markdown content
- Category badges with color coding (Access, Network, Email, Software, Hardware, Security, Cloud, Database)
- Auto-generated tags for organization
- Draft / Published status tracking
- Creation date metadata

---

## 8. Multi-Platform Integrations

Four supported ITSM platforms with two-way communication:

| Platform | Type | Configuration |
|----------|------|---------------|
| **Freshdesk** | Popular | Domain + API Key |
| **Zendesk** | Popular | Subdomain + Email + API Token |
| **Jira Service Management** | New | Domain + Email + API Token |
| **ServiceNow** | Enterprise | Instance + Username + Password |

Each integration supports:
- Ticket sync (pull tickets into Fixly)
- Reply/response sending (push responses back)
- Real-time webhooks for instant updates
- Connection health monitoring with last-sync timestamps
- One-click setup dialogs with credential validation
- Disconnect / reconfigure at any time

---

## 9. Freshdesk Ticket Seeder

- Built-in API endpoint to populate Freshdesk with up to 50 realistic ITSM test tickets
- 7 categories: Network (10), Software (10), Hardware (8), Access (8), Email (5), Infrastructure (5), General (4)
- Randomized status distribution (40% open, 25% pending, 25% resolved, 10% closed)
- 15 unique requester personas with category-specific descriptions
- Rate-limit-safe with built-in delays

---

## 10. Team Management & RBAC

- **Five roles**: Owner, Admin, Manager, Agent, Viewer
- Granular feature-level permissions per team member:
  - Ticket Classifier, Chatbot, Analytics, Agents, Insights, Knowledge Base, Integrations, Settings
- Sidebar navigation dynamically hides features the user cannot access
- Owner/Admin can invite members, set roles, and configure permissions
- Edit or remove members with confirmation dialogs
- Credential display with copy-to-clipboard for easy sharing

---

## 11. Settings & Configuration

### Organization
- Name, industry (Technology, Healthcare, Finance, Education, Retail, Manufacturing, Other), and size

### AI Configuration
- **Classification Confidence Threshold** (0–100%) — tickets below the threshold are flagged for manual review
- **Auto-classify toggle** — enable/disable automatic classification on ticket sync

### Billing
- Current plan display (Free Trial / Active Subscription)
- Upgrade path

---

## 12. Authentication & Profile

- Email/password login and signup
- Google OAuth support
- Organization name and size captured at signup
- Profile page to edit name and change password
- Secure session management via Supabase Auth

---

## 13. Marketing & Landing Pages

| Page | Content |
|------|---------|
| **/** | Hero, platform modules overview, capabilities, how-it-works flow, integration showcase, testimonials, security features, pricing tiers |
| **/features** | Detailed feature breakdown |
| **/how-it-works** | 3-step process: Connect → Classify & Route → Resolve & Learn |
| **/pricing** | Starter ($49/mo), Pro ($199/mo), Enterprise (custom) |
| **/integrations-info** | Integration platform details |

---

## Tech Stack

| Layer | Technology |
|-------|------------|
| Frontend | Next.js 16 (App Router), React 19, Tailwind CSS 4, Lucide Icons, Recharts |
| Backend | Next.js API Routes (`/api/v1/*`) |
| AI | Anthropic Claude (claude-sonnet-4-5-20250514) via `@anthropic-ai/sdk` |
| Database | Supabase (PostgreSQL + pgvector for embeddings) |
| Auth | Supabase Auth with row-level security |
| State | zustand (available for global state) |

---

*Built with Fixly AI — transforming IT support with intelligent automation.*
