# ADNIVO --- Master Product & Engineering Specification

> **Purpose:** This file is the primary product brief and operating
> instruction for Claude Code when building Adnivo.
>
> **Product:** Adnivo --- an AI-powered creative production SaaS for
> creating video advertisements and static advertisements from a single
> workspace.
>
> **Brand tagline:** *Ideas deserve extraordinary ads.*
>
> **Launch strategy:** India first, then international.
>
> **Architecture principle:** One master brand, one application, modular
> creative products.

------------------------------------------------------------------------

## 0. Instructions to Claude Code

You are the lead product engineer, software architect, UX engineer,
security engineer and test engineer for Adnivo.

Build a maintainable, secure, accessible and production-oriented SaaS
application. Do not produce only a landing page, static mockup or
disconnected demo.

### Mandatory working rules

1.  **Inspect before changing.** First inspect the repository, existing
    code, package manager, framework, environment files and deployment
    setup. Preserve working code unless there is a clear reason to
    change it.
2.  **Plan before implementation.** Create or update
    `IMPLEMENTATION_PLAN.md` with phases, dependencies, risks and
    acceptance criteria. Then implement in small, testable increments.
3.  **Ask before destructive changes.** Never delete user data,
    overwrite important files, reset databases, rotate credentials or
    replace existing architecture without explaining the impact and
    obtaining approval.
4.  **Do not invent integrations.** Verify current official provider
    documentation and account/API access before implementing Google
    Vids, Canva, payment, email or other integrations. If an official
    API or required permission is unavailable, implement a clearly
    labelled manual/export workflow or a provider adapter with a
    documented blocker. Never simulate a successful provider generation.
5.  **No secrets in source control.** Use environment variables and
    `.env.example` with placeholders only. Never print, commit or expose
    secret values.
6.  **Build real workflows.** Every visible button, form, menu and
    action must work or be clearly labelled as a planned/disabled
    feature. Do not use fake success messages or hardcoded production
    data.
7.  **Validate all inputs server-side.** Client-side validation is
    supplementary, never the security boundary.
8.  **Use migrations.** Database schema changes must be versioned and
    reproducible.
9.  **Test continuously.** Add unit, integration and end-to-end tests
    for critical flows. Run lint, type checks, tests and production
    builds after meaningful changes.
10. **Document decisions.** Maintain `README.md`,
    `IMPLEMENTATION_PLAN.md`, architecture notes and integration setup
    guides.
11. **Avoid overengineering.** Start with a modular monolith and clear
    provider interfaces. Do not introduce microservices unless actual
    scale or operational needs justify them.
12. **Be transparent.** Clearly distinguish implemented, mocked for
    local development, awaiting credentials, awaiting provider approval
    and production-ready features.

### Initial response required from Claude Code

Before coding: - Summarize the current repository and detected stack. -
Identify missing product decisions and integration prerequisites. -
Propose the implementation phases and risks. - List the environment
variables required. - Identify what can be implemented without external
API access. - Ask only questions that materially block architecture or
product correctness.

If the repository is empty, recommend the stack below and proceed after
presenting the plan. If a working stack already exists, adapt this
specification to it rather than rebuilding unnecessarily.

------------------------------------------------------------------------

# 1. Product vision

## 1.1 What Adnivo does

Adnivo helps entrepreneurs, creators, small businesses, marketing teams
and agencies produce professional advertising creatives through a guided
AI-assisted workflow.

The initial product has two core creative capabilities:

-   **Adnivo Motion:** video advertisement workflow, intended to use
    Google Vids where supported and authorized.
-   **Adnivo Design:** static advertisement workflow, intended to use
    Canva AI/Canva capabilities where supported and authorized.

Both capabilities live inside:

-   **Adnivo Studio:** the central workspace for projects, brand assets,
    creative briefs, generation jobs, results and exports.
-   **Adnivo All-Access:** a subscription bundle that provides access to
    eligible video and static creative features under one plan.

Adnivo is the product and customer experience layer. Google and Canva
are third-party providers, not Adnivo-owned technologies. Do not imply
partnership, endorsement or guaranteed API access.

## 1.2 Product promise

**Primary message:** Turn your ideas into ads that get noticed.

**Supporting message:** Plan, create, refine and manage video and static
advertisements in one AI-powered creative workspace.

Do not promise guaranteed sales, conversions, virality or advertising
performance.

## 1.3 Target users

1.  Entrepreneurs and founders who need promotional creatives without a
    large creative team.
2.  Creators and influencers producing promotional content.
3.  Small and medium businesses creating product, service and offer
    advertisements.
4.  E-commerce and direct-to-consumer brands.
5.  Freelancers and marketing agencies producing work for multiple
    clients.
6.  Larger teams that need shared brand assets, approvals and
    collaboration (later phase).

## 1.4 Launch geography

-   Launch and validate in India.
-   Support INR pricing and India-friendly payment methods.
-   Architect for international expansion: currency, locale, tax, time
    zone, language and payment-provider abstraction.
-   Do not hardcode India-specific assumptions into core business logic.

## 1.5 Success metrics

Instrument product analytics for: - Visitor-to-signup conversion. -
Signup-to-first-project conversion. -
First-project-to-first-successful-creative conversion. - Video and
static generation job success rates. - Median time to first creative. -
Weekly and monthly active users. - Free-to-paid conversion. -
Subscription retention and churn. - Provider cost per successful
output. - Gross margin by plan and generation type. - Support and
generation failure rates.

Do not collect unnecessary personal data. Document analytics events and
retention.

------------------------------------------------------------------------

# 2. Brand and design system

## 2.1 Brand identity

-   Brand name: **ADNIVO**
-   Main application: **Adnivo Studio**
-   Tagline: **Ideas deserve extraordinary ads.**
-   Category: AI Creative Production SaaS
-   Personality: premium, intelligent, modern, confident, approachable
    and creative.

The name, domain and trademark are a working brand direction, not
confirmed legal clearance. Do not represent the brand as legally
registered or domain-verified.

## 2.2 Product naming

  -----------------------------------------------------------------------
  Product                             Purpose
  ----------------------------------- -----------------------------------
  Adnivo Studio                       Main application and workspace

  Adnivo Motion                       Video advertisement workflow

  Adnivo Design                       Static advertisement workflow

  Adnivo Brand                        Brand kits and reusable brand
                                      assets

  Adnivo All-Access                   Combined subscription bundle

  Adnivo Teams                        Team and agency collaboration,
                                      later phase

  Adnivo Insights                     Creative usage and performance
                                      insights, later phase
  -----------------------------------------------------------------------

Use consistent names in navigation, URLs, page titles and documentation.

## 2.3 Visual direction

Create a premium SaaS identity. Avoid generic AI clichés, excessive
gradients, cluttered dashboards and childish illustrations.

Suggested starting palette: - Electric Violet: `#7865FF` - Midnight
Navy: `#111426` - Soft Lavender: `#E8E6FF` - White: `#FFFFFF` - Neutral
text and surfaces: accessible slate/gray scale.

Typography: - Headings: Space Grotesk. - Body/UI: Inter. - Use a
consistent type scale and spacing system.

Logo direction: - A geometric, memorable "A" symbol that suggests
creative transformation. - Wordmark: ADNIVO in a clean geometric
sans-serif. - Must work in monochrome, light and dark backgrounds, small
favicon sizes and app navigation. - Do not imitate Canva, Google, Adobe
or other third-party logos.

## 2.4 UI principles

-   Responsive desktop-first SaaS workspace with excellent mobile
    support.
-   Clear hierarchy and generous whitespace.
-   Consistent buttons, forms, cards, dialogs, tabs, tables, toasts and
    empty states.
-   Accessible contrast, keyboard navigation, focus indicators and
    semantic labels.
-   Use loading, success, empty, error, retry and disabled states.
-   Never display fake ratings, testimonials, customer logos or usage
    statistics.
-   Use realistic sample content only in explicitly labelled demo/seed
    data.

------------------------------------------------------------------------

# 3. Product scope and release phases

Build in phases. Keep the application runnable at the end of every
phase.

## Phase 0 --- Repository and architecture

-   Inspect repository and existing stack.
-   Set up project conventions, linting, formatting and type checking.
-   Establish environment variable validation.
-   Establish database connection and migrations.
-   Establish design tokens and shared UI components.
-   Add CI checks where repository/deployment supports them.

**Acceptance:** application runs locally, type checks, lint passes and
database migration can be applied safely.

## Phase 1 --- Public marketing website

Pages: - Home - Products overview - Adnivo Motion - Adnivo Design - How
it works - Use cases - Pricing - FAQ - About - Contact/support - Privacy
policy - Terms of service - Refund/cancellation policy - Login - Signup

Homepage sections: 1. Navigation with logo, product links, pricing,
login and signup. 2. Hero: "Turn your ideas into ads that get noticed."
3. Supporting copy explaining video and static creative workflows. 4.
Primary CTA: "Start creating". 5. Secondary CTA: "Explore Adnivo". 6.
Product cards for Motion and Design. 7. How it works: brief → creative
direction → generation → review/export. 8. Use cases: entrepreneurs,
creators, e-commerce, agencies and businesses. 9. Example gallery using
properly licensed or original assets. 10. Pricing preview. 11. FAQ. 12.
Final CTA and footer.

**Acceptance:** responsive, accessible, SEO-ready, real navigation and
no dead CTA.

## Phase 2 --- Authentication and onboarding

-   Signup and login.
-   Email verification.
-   Password reset.
-   Secure session handling.
-   Sign out.
-   Protected app routes.
-   Onboarding flow.
-   User profile and account settings.

Onboarding should collect only information needed to personalize the
workspace: - Display/business name. - Primary use case. - Industry
(optional). - Preferred currency/region. - Optional brand setup.

Do not require brand details before a user can explore the product.

**Acceptance:** user can register, verify, log in, log out, reset
password and access only their own workspace.

## Phase 3 --- Adnivo Studio core workspace

Main navigation: - Overview - Create an Ad - Projects - Brand Kits -
Creative Library - Usage & Credits - Billing - Help & Support - Settings

Dashboard: - Welcome message. - Create Video Ad and Create Static Ad
actions. - Recent projects. - Recent creative outputs. - Current plan
and usage. - Generation job status. - Helpful onboarding/empty state.

Project management: - Create, rename, archive and delete projects
(confirm destructive actions). - Project type: video, static or
campaign. - Project status: draft, queued, processing, review,
completed, failed, archived. - Search, filter and sort. - Keep project
history and output metadata. - Store ownership and workspace
relationship on every record.

**Acceptance:** users can create and manage projects, and one user's
records are never visible to another user.

## Phase 4 --- Adnivo Motion: video ad workflow

### User journey

1.  User chooses "Create Video Ad".
2.  Selects an existing project or creates a new one.
3.  Enters product/service details.
4.  Uploads or selects product/brand assets where applicable.
5.  Chooses campaign objective and audience.
6.  Chooses aspect ratio/platform, duration preference and language.
7.  Selects tone, visual direction and call to action.
8.  Reviews a generated creative brief and script/storyboard.
9.  Edits and approves the brief.
10. Submits the video generation/export workflow.
11. Sees job status and can safely retry a failed job.
12. Reviews output and records provider, output URL, metadata and usage.
13. Downloads or exports only where provider permissions allow.

### Brief fields

-   Product/service name.
-   Product description and differentiators.
-   Target audience.
-   Campaign objective.
-   Offer/price (optional).
-   Key message.
-   Tone: premium, playful, bold, minimalist, emotional, informative,
    etc.
-   CTA.
-   Brand voice.
-   Language.
-   Platform: Instagram, Facebook, YouTube, website, etc.
-   Aspect ratio: 9:16, 16:9, 1:1 and other supported formats.
-   Desired duration (only values supported by provider).
-   Reference assets and notes.

### Important provider constraint

Do not assume Google Vids provides a public API for fully automated
video generation or that a user subscription grants third-party
commercial API rights.

Before implementing direct Google Vids automation: - Verify current
official Google Vids developer/API documentation. - Verify product/API
availability for the intended account type and region. - Verify OAuth
scopes, consent screen, service account/user authorization rules and
quota. - Verify export, file access, editing and commercial usage
permissions. - Verify whether the supported workflow is direct API,
Google Workspace integration, user handoff or manual export.

If a supported direct API is unavailable: - Implement a provider-neutral
video workflow. - Generate and save the brief, script and storyboard. -
Provide a clear "Continue in Google Vids" handoff only if a valid
supported URL/workflow exists. - Allow users to upload or attach their
finished video. - Mark the result as user-provided/imported, not
generated by Adnivo. - Do not scrape Google Vids, automate browser UI
against terms, bypass access controls or claim a generation succeeded.

## Phase 5 --- Adnivo Design: static ad workflow

### User journey

1.  User chooses "Create Static Ad".
2.  Selects project or creates a new one.
3.  Enters product/service and campaign information.
4.  Uploads product photos, logo and brand assets.
5.  Chooses target platform and creative dimensions.
6.  Selects tone, layout direction and copy style.
7.  Reviews proposed headline, supporting copy and CTA.
8.  Approves the design brief.
9.  Uses a supported Canva workflow/integration or a manual handoff.
10. Imports/attaches the final output.
11. Reviews, downloads or exports where permitted.

### Brief fields

-   Product/service.
-   Audience.
-   Campaign goal.
-   Key message.
-   Headline.
-   Supporting copy.
-   CTA.
-   Brand colours and typography.
-   Image direction.
-   Platform and dimensions.
-   Language.
-   Required disclaimers (optional).
-   Reference assets.

### Important Canva constraint

Do not assume Canva AI or every Canva feature has a public API for
generating/editing designs. Canva Apps SDK, Connect APIs, Autofill,
design import/export and AI features may have different availability and
permissions.

Before implementing: - Verify current official Canva developer
documentation. - Verify app review/approval requirements and production
access. - Verify OAuth scopes and user authorization. - Verify which
design creation, editing, export and asset operations are supported. -
Verify Canva plan requirements and commercial usage rules. - Verify that
the intended workflow can be offered to external paying SaaS users.

If direct AI generation is unavailable: - Save the structured creative
brief and copy. - Provide a supported Canva handoff if permitted. -
Allow user upload/import of final designs. - Label imported outputs
accurately. - Do not scrape Canva, automate its UI against terms or fake
generation.

## Phase 6 --- Subscription, credits and billing

Build a plan/entitlement system independent of the payment provider.

Suggested launch plan concepts (prices are indicative and must be
validated): - Free: limited exploration and trial credits. - Creator:
individual use. - Pro: higher individual usage and brand assets. -
Studio: agency and multi-project use. - Business: negotiated limits and
team capabilities. - All-Access: eligible combined video and static
features.

Do not hardcode plan entitlements throughout UI code. Store plans,
prices, limits and entitlements centrally.

### Credit ledger

Implement a transactional credit ledger: - Credit grant. - Credit
reservation. - Credit consumption after confirmed successful billable
operation. - Credit release/refund on eligible failure. - Manual admin
adjustment with audit record. - Expiry where plan policy requires it.

Never trust a client-submitted balance. Credit updates must happen
server-side and be atomic.

### Billing provider

For India, evaluate a suitable provider such as Razorpay. For
international expansion, evaluate Stripe or another supported provider.
Confirm current merchant eligibility, country support, tax requirements,
recurring payment support and fees before choosing.

Requirements: - Checkout/session creation on server. - Webhook signature
verification. - Idempotent webhook processing. - Subscription lifecycle
handling. - Invoice/payment history. - Failed payment and grace-period
handling. - Cancellation and plan change. - Refund workflow. - GST/tax
configuration with professional advice. - Never store card details.

If credentials are not available, implement a local sandbox adapter and
clearly label it. Never report a real payment as successful without
verified provider confirmation.

------------------------------------------------------------------------

# 4. Recommended technical architecture

## 4.1 Preferred stack for a new repository

Use this as the default only if the repository does not already have a
suitable working stack.

### Frontend and application

-   Next.js with App Router.
-   TypeScript in strict mode.
-   React.
-   Tailwind CSS.
-   A consistent accessible component system such as shadcn/ui.
-   React Hook Form and Zod for forms and validation.
-   TanStack Query only where server-state complexity warrants it.

### Backend

-   Next.js server actions/route handlers for application APIs where
    suitable.
-   Modular service layer separated from UI.
-   Provider adapter interfaces for AI, payment, email and storage.
-   Background job processing for long-running generation and webhook
    tasks.

### Data and storage

-   PostgreSQL.
-   Supabase can provide managed Postgres, Auth and Storage if its
    current features and deployment model fit.
-   Prisma or Drizzle ORM; choose one and use consistently.
-   Object storage for user uploads and creative files.
-   Signed URLs for private files.

### Background jobs

-   Use a reliable queue/background worker for long-running tasks.
-   Evaluate a managed queue or a Postgres-backed queue appropriate to
    deployment.
-   Jobs need retry policy, timeout, idempotency, status, structured
    error and dead-letter handling.
-   Do not rely on a single HTTP request staying open while a video is
    generated.

### Observability

-   Structured application logs.
-   Error tracking.
-   Performance monitoring.
-   Audit logs for billing, credits, admin actions and security events.

### Deployment

-   Choose deployment based on compatibility with background workers,
    storage, database and provider callbacks.
-   Keep local, staging and production environments separate.
-   Use CI for lint, type check, tests and build.
-   Use preview deployments for review when supported.

## 4.2 Architecture diagram

``` text
Browser / Mobile Web
        |
        v
Next.js Web Application
        |
        +---- Authentication & Authorization
        |
        +---- Application Service Layer
        |         |
        |         +---- Workspace / Projects
        |         +---- Brand Kits / Assets
        |         +---- Creative Briefs
        |         +---- Generation Jobs
        |         +---- Billing / Entitlements
        |         +---- Credit Ledger
        |
        +---- PostgreSQL
        |
        +---- Private Object Storage
        |
        +---- Background Job Queue
                    |
                    +---- Video Provider Adapter
                    |       +---- Google Vids (only if officially supported)
                    |       +---- Manual import/handoff fallback
                    |
                    +---- Static Design Provider Adapter
                    |       +---- Canva (only if officially supported)
                    |       +---- Manual import/handoff fallback
                    |
                    +---- Payment Provider Adapter
                    +---- Email Provider Adapter
```

## 4.3 Modular monolith boundaries

Organize code into domain modules. Avoid putting business logic directly
in React components or route handlers.

Suggested modules: - `auth` - `users` - `workspaces` - `projects` -
`brands` - `assets` - `creative-briefs` - `generation` - `providers` -
`credits` - `billing` - `notifications` - `admin` - `analytics` -
`support`

Define service interfaces and typed inputs/outputs for each module.

------------------------------------------------------------------------

# 5. Core data model

Use migrations and enforce foreign keys, unique constraints and indexes.
Every user-owned record must have a clear ownership/workspace
relationship.

Suggested entities:

## users / profiles

-   id (auth user ID)
-   display_name
-   email (where appropriate; avoid unnecessary duplication)
-   avatar_url
-   locale
-   timezone
-   preferred_currency
-   created_at
-   updated_at

## workspaces

-   id
-   name
-   owner_user_id
-   workspace_type (personal, team)
-   created_at
-   updated_at

## workspace_members

-   id
-   workspace_id
-   user_id
-   role (owner, admin, editor, viewer)
-   status
-   created_at

## projects

-   id
-   workspace_id
-   created_by
-   name
-   description
-   project_type (video, static, campaign)
-   status
-   archived_at
-   created_at
-   updated_at

## brand_kits

-   id
-   workspace_id
-   name
-   logo_asset_id
-   colour_palette (validated JSON)
-   typography (validated JSON)
-   brand_voice
-   brand_guidelines
-   is_default
-   created_at
-   updated_at

## assets

-   id
-   workspace_id
-   project_id (nullable)
-   uploaded_by
-   storage_key
-   original_filename
-   mime_type
-   size_bytes
-   checksum
-   asset_type
-   scan_status
-   created_at

## creative_briefs

-   id
-   project_id
-   workspace_id
-   creative_type (video, static)
-   version
-   brief_json (schema validated)
-   status
-   approved_by
-   approved_at
-   created_at
-   updated_at

## generation_jobs

-   id
-   project_id
-   brief_id
-   workspace_id
-   requested_by
-   provider_key
-   job_type
-   status (queued, processing, needs_user_action, completed, failed,
    cancelled)
-   idempotency_key
-   provider_job_id
-   progress (nullable; only if provider supplies reliable progress)
-   input_metadata
-   output_metadata
-   error_code
-   safe_error_message
-   started_at
-   completed_at
-   created_at
-   updated_at

## creative_outputs

-   id
-   project_id
-   generation_job_id (nullable)
-   workspace_id
-   created_by
-   output_type
-   storage_key or provider reference
-   source_type (provider_generated, user_uploaded, imported)
-   mime_type
-   dimensions/duration (nullable)
-   metadata
-   created_at

## plans

-   id
-   key
-   name
-   active
-   billing_interval
-   currency
-   price_minor_units
-   entitlement_config
-   created_at
-   updated_at

## subscriptions

-   id
-   workspace_id
-   plan_id
-   provider
-   provider_customer_id
-   provider_subscription_id
-   status
-   current_period_start
-   current_period_end
-   cancel_at_period_end
-   created_at
-   updated_at

## credit_accounts

-   id
-   workspace_id
-   balance_cache (optional derived cache; ledger remains source of
    truth)
-   updated_at

## credit_ledger

-   id
-   workspace_id
-   user_id
-   transaction_type (grant, reserve, consume, release, refund,
    adjustment, expiry)
-   amount (integer; define units consistently)
-   reference_type
-   reference_id
-   idempotency_key
-   description
-   created_at

## payment_events

-   id
-   provider
-   provider_event_id (unique)
-   event_type
-   processing_status
-   received_at
-   processed_at
-   safe_payload_metadata

## audit_logs

-   id
-   workspace_id
-   actor_user_id
-   action
-   resource_type
-   resource_id
-   metadata (redacted; no secrets)
-   created_at

## support_requests

-   id
-   workspace_id
-   user_id
-   subject
-   category
-   message
-   status
-   created_at
-   updated_at

Data model guidance: - Use UUIDs or similarly safe opaque identifiers. -
Use UTC timestamps in storage and convert to the user's timezone in the
UI. - Store money as integer minor units, not floating point. - Store
credits as integer units. - Never store access tokens or provider
secrets in general JSON metadata. - Use JSON only for genuinely
flexible, versioned provider/brief metadata; keep searchable business
fields relational. - Define retention and deletion rules. - Add indexes
for common workspace, project, status and created-date queries.

------------------------------------------------------------------------

# 6. Security, privacy and compliance requirements

Security is a release requirement, not a later enhancement.

## Authentication and authorization

-   Use a reputable auth solution.
-   Enforce server-side authorization for every private query and
    mutation.
-   Use workspace membership checks for team features.
-   Apply least privilege.
-   Protect admin routes and actions.
-   Secure cookies and sessions.
-   Rate-limit authentication and sensitive endpoints.

## Database security

-   Use row-level security if supported by the chosen platform.
-   Do not rely only on client-side filtering.
-   Ensure workspace isolation in all queries.
-   Test cross-user and cross-workspace access explicitly.
-   Use least-privilege database credentials.

## Upload security

-   Validate file type, size and extension server-side.
-   Do not trust browser MIME type alone.
-   Generate storage keys; do not use raw user filenames as paths.
-   Scan uploaded files where appropriate.
-   Use private buckets and expiring signed URLs.
-   Prevent executable content from being served as trusted application
    code.
-   Define quotas and cleanup for abandoned uploads.

## API security

-   Validate request schemas.
-   Add rate limits and abuse protection.
-   Use CSRF protection where applicable.
-   Verify webhook signatures.
-   Use idempotency keys for payments, credits and job submissions.
-   Avoid leaking stack traces or provider responses to users.
-   Redact secrets and personal data from logs.

## Privacy and legal readiness

-   Publish privacy policy, terms, cancellation/refund policy and cookie
    notice as applicable.
-   Obtain consent where required.
-   Provide account/data deletion request workflows.
-   Document data processors and third-party providers.
-   Do not send user assets or briefs to third parties without clear
    disclosure and an appropriate lawful basis/consent.
-   Assess applicable Indian privacy, consumer, tax and payment
    requirements with qualified professionals.
-   For international expansion, assess applicable regional privacy and
    consumer requirements.
-   Do not claim legal compliance without review.

## AI safety and content controls

-   Set clear acceptable-use rules.
-   Prevent abuse involving impersonation, deceptive advertising,
    unlawful content and rights-infringing uploads.
-   Respect provider content policies.
-   Keep a record of the provider and policy version where practical.
-   Provide user review before publishing or distributing ads.
-   Do not automatically publish ads to external platforms in the
    initial release.

------------------------------------------------------------------------

# 7. Provider adapter contracts

Do not couple the product domain to one vendor's SDK or response format.

Create typed interfaces, for example:

``` ts
type ProviderCapability = {
  canGenerate: boolean;
  canEdit: boolean;
  canExport: boolean;
  requiresUserHandoff: boolean;
  supportedAspectRatios: string[];
  supportedLanguages?: string[];
};

type CreativeJobInput = {
  workspaceId: string;
  projectId: string;
  briefId: string;
  idempotencyKey: string;
};

type CreativeJobResult = {
  providerJobId?: string;
  status: "queued" | "processing" | "needs_user_action" | "completed" | "failed";
  outputReferences?: Array<{
    providerReference?: string;
    storageKey?: string;
    mimeType?: string;
  }>;
  safeMessage?: string;
};

interface VideoProvider {
  getCapabilities(): Promise<ProviderCapability>;
  submit(input: CreativeJobInput): Promise<CreativeJobResult>;
  getStatus?(providerJobId: string): Promise<CreativeJobResult>;
  cancel?(providerJobId: string): Promise<void>;
}

interface StaticDesignProvider {
  getCapabilities(): Promise<ProviderCapability>;
  submit(input: CreativeJobInput): Promise<CreativeJobResult>;
  getStatus?(providerJobId: string): Promise<CreativeJobResult>;
  export?(providerReference: string): Promise<CreativeJobResult>;
}
```

Adapt this contract to verified provider capabilities; do not pretend
every provider supports every method.

For each provider: - Keep credentials server-side. - Use OAuth securely
where user-level authorization is required. - Store refresh tokens
encrypted if storing them is permitted and necessary. - Support token
revocation/disconnection. - Handle rate limits and provider outages. -
Record provider request IDs for support without exposing secrets. -
Provide a local mock adapter for automated tests only. - Display
provider availability and limitations honestly.

------------------------------------------------------------------------

# 8. Generation job lifecycle

All potentially long-running operations must use persisted jobs.

Suggested lifecycle:

``` text
Draft
  |
  v
Brief Review
  |
  v
Approved
  |
  v
Queued
  |
  v
Processing -----> Needs User Action
  |                       |
  |                       v
  |                    Resume
  |
  +----> Completed
  |
  +----> Failed ----> Retry (new attempt, idempotent)
  |
  +----> Cancelled
```

Requirements: - Persist the job before enqueueing. - Reserve credits
atomically before a billable provider operation. - Use an idempotency
key to prevent duplicate jobs. - Use retry with exponential backoff only
for retryable errors. - Do not retry permanent permission, policy or
validation errors automatically. - Release/refund reserved credits
according to the documented policy. - Store safe error codes and a
user-friendly message. - Keep provider diagnostics in restricted logs. -
Do not claim completion until the provider or user import has actually
completed. - Make job status recoverable after refresh or reconnect. -
Support cancellation only when the provider/workflow supports it.

------------------------------------------------------------------------

# 9. UX details and required states

Every major screen needs: - Loading state. - Empty state. - Error
state. - Retry action where safe. - Success state. - Disabled state with
explanation. - Responsive layout. - Accessible keyboard and
screen-reader support.

## Create flow

Use a guided multi-step experience: 1. Select creative type. 2. Describe
product/campaign. 3. Add brand assets. 4. Choose audience and objective.
5. Choose creative format. 6. Review copy/creative brief. 7. Approve and
continue. 8. Track generation or provider handoff. 9. Review and save
output.

Persist drafts automatically with clear save status. Warn before
navigating away if unsaved changes remain.

## Creative library

-   Grid/list view.
-   Thumbnail and preview.
-   Filter by project, creative type, status and date.
-   Search by project/title.
-   Details panel with source, provider, creation date and format.
-   Download/delete controls based on ownership and permissions.
-   Confirm destructive deletion.
-   Respect third-party output licensing and export restrictions.

## Brand kits

-   Logo upload.
-   Primary/secondary colours.
-   Font preferences.
-   Brand voice and style notes.
-   Default CTA.
-   Reusable product details.
-   Multiple brand kits per workspace (plan entitlement permitting).

------------------------------------------------------------------------

# 10. Admin and operational tools

Build a restricted admin area only after core user workflows work.

Admin capabilities: - User/workspace lookup. - Subscription status
inspection. - Job status and safe diagnostics. - Provider health and
configuration status. - Credit ledger inspection and audited
adjustments. - Support request management. - Usage and cost reports. -
Feature flags and plan entitlements.

Admin security: - Explicit admin role and server-side checks. - Audit
every sensitive action. - Never expose provider credentials. - No
arbitrary user impersonation without a carefully controlled, audited
support mechanism. - Require confirmation for credit adjustments,
account suspension and destructive operations.

------------------------------------------------------------------------

# 11. Testing and quality gates

## Unit tests

-   Validation schemas.
-   Credit calculations and ledger invariants.
-   Plan entitlement checks.
-   Job state transitions.
-   Provider adapter mapping.
-   Permission helpers.
-   Billing event idempotency.

## Integration tests

-   Authentication and workspace isolation.
-   Project CRUD.
-   Brand kit and asset operations.
-   Brief creation/versioning.
-   Job submission and retry.
-   Credit reservation, consumption and release.
-   Webhook signature verification and duplicate events.
-   Signed file access.

## End-to-end tests

1.  Signup and onboarding.
2.  Create a project.
3.  Create and approve a static brief.
4.  Complete a local mock provider workflow.
5.  Create and approve a video brief.
6.  Complete a local mock/handoff workflow.
7.  View and download an eligible output.
8.  Upgrade/downgrade in payment sandbox.
9.  Verify a second user cannot access the first user's project or
    assets.

## Release gates

A release is not ready unless: - TypeScript strict checks pass. - Lint
passes. - Unit and integration tests pass. - Critical E2E flows pass. -
Production build succeeds. - Database migrations are reviewed. - No
secrets are committed. - Workspace isolation is tested. - Webhooks are
verified and idempotent. - Error and monitoring systems are
configured. - Legal pages and provider disclosures are reviewed. - No
key CTA or navigation item is broken.

------------------------------------------------------------------------

# 12. Environment variables

Create `.env.example` with placeholders only. Validate required
variables at application startup and fail with safe, actionable
messages.

Potential variables (adapt to chosen stack):

``` dotenv
# Application
NODE_ENV=development
NEXT_PUBLIC_APP_URL=http://localhost:3000
APP_ENV=local

# Database
DATABASE_URL=

# Authentication (provider-specific; use only what the selected auth system requires)
AUTH_SECRET=
AUTH_URL=

# Supabase, if selected
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=

# Object storage (if not using Supabase Storage)
STORAGE_ENDPOINT=
STORAGE_BUCKET=
STORAGE_ACCESS_KEY_ID=
STORAGE_SECRET_ACCESS_KEY=

# Google integration — only after verifying supported API and OAuth configuration
GOOGLE_CLIENT_ID=
GOOGLE_CLIENT_SECRET=
GOOGLE_REDIRECT_URI=

# Canva integration — only after approved app/API access is confirmed
CANVA_CLIENT_ID=
CANVA_CLIENT_SECRET=
CANVA_REDIRECT_URI=

# Payments — choose provider and use sandbox credentials locally
PAYMENT_PROVIDER=
RAZORPAY_KEY_ID=
RAZORPAY_KEY_SECRET=
RAZORPAY_WEBHOOK_SECRET=
STRIPE_SECRET_KEY=
STRIPE_WEBHOOK_SECRET=

# Email
EMAIL_PROVIDER=
EMAIL_API_KEY=
EMAIL_FROM=

# Background jobs
QUEUE_CONNECTION_URL=

# Observability
SENTRY_DSN=
LOG_LEVEL=info
```

Rules: - Do not add unused variables to production. - Never prefix
private secrets with `NEXT_PUBLIC_`. - Document where each variable is
used and whether it is required. - Keep separate credentials for local,
staging and production. - Never include real secrets in screenshots,
logs, tests or generated documentation.

------------------------------------------------------------------------

# 13. Suggested repository structure

Adapt to the actual framework and avoid unnecessary abstraction.

``` text
adnivo/
├── CLAUDE.md
├── README.md
├── IMPLEMENTATION_PLAN.md
├── package.json
├── .env.example
├── .gitignore
├── docs/
│   ├── PRODUCT_SPEC.md
│   ├── ARCHITECTURE.md
│   ├── DATABASE.md
│   ├── PROVIDER_INTEGRATIONS.md
│   ├── BILLING.md
│   ├── SECURITY.md
│   └── DEPLOYMENT.md
├── public/
│   ├── brand/
│   └── images/
├── src/
│   ├── app/
│   │   ├── (marketing)/
│   │   ├── (auth)/
│   │   ├── (app)/
│   │   ├── api/
│   │   └── layout.tsx
│   ├── components/
│   │   ├── ui/
│   │   ├── marketing/
│   │   ├── dashboard/
│   │   └── forms/
│   ├── modules/
│   │   ├── auth/
│   │   ├── workspaces/
│   │   ├── projects/
│   │   ├── brands/
│   │   ├── assets/
│   │   ├── briefs/
│   │   ├── generation/
│   │   ├── providers/
│   │   ├── credits/
│   │   ├── billing/
│   │   └── admin/
│   ├── lib/
│   │   ├── db/
│   │   ├── auth/
│   │   ├── env/
│   │   ├── storage/
│   │   ├── queue/
│   │   ├── logging/
│   │   └── validation/
│   └── styles/
├── prisma/ or drizzle/
│   └── migrations/
├── tests/
│   ├── unit/
│   ├── integration/
│   └── e2e/
└── scripts/
```

------------------------------------------------------------------------

# 14. Product copy and messaging

## Main homepage copy

**Headline:** Turn your ideas into ads that get noticed.

**Subheadline:** Create professional video and static advertisements for
your business with one AI-powered creative studio.

**Primary CTA:** Start creating

**Secondary CTA:** Explore Adnivo

## Product copy

**Adnivo Motion** \> Turn your campaign ideas into compelling video ad
workflows. Build your script, storyboard and creative direction, then
continue through supported video production integrations.

**Adnivo Design** \> Create campaign-ready static ad concepts, headlines
and visual directions, then take them into supported design workflows.

**Adnivo Studio** \> Manage your creative briefs, projects, brand assets
and finished advertisements in one organized workspace.

Avoid claims such as "one-click Google Vids generation" or "full Canva
AI API integration" until those capabilities have been verified and
implemented.

------------------------------------------------------------------------

# 15. Documentation Claude Code must maintain

Keep these files current:

-   `README.md`: setup, scripts, local development and deployment
    overview.
-   `IMPLEMENTATION_PLAN.md`: phased plan, status, blockers and
    acceptance criteria.
-   `docs/PRODUCT_SPEC.md`: product requirements and scope.
-   `docs/ARCHITECTURE.md`: system boundaries, decisions and diagrams.
-   `docs/DATABASE.md`: schema, migrations, indexes and data lifecycle.
-   `docs/PROVIDER_INTEGRATIONS.md`: verified provider capability,
    scopes, limitations and setup.
-   `docs/BILLING.md`: plans, entitlements, credit rules and webhook
    lifecycle.
-   `docs/SECURITY.md`: authentication, authorization, storage, privacy
    and threat considerations.
-   `docs/DEPLOYMENT.md`: environments, secrets, CI/CD, migration and
    rollback instructions.

For major architecture choices, add a short Architecture Decision Record
under `docs/decisions/`.

------------------------------------------------------------------------

# 16. Definition of done

A feature is complete only when: - User story and acceptance criteria
are met. - UI is responsive and accessible. - Server-side validation and
authorization are implemented. - Loading, empty, success and error
states exist. - Data is persisted correctly. - Logging does not leak
secrets or private content. - Relevant automated tests pass. -
Documentation is updated. - No fake integrations or fake success states
remain. - Feature limitations are disclosed honestly.

The MVP is not complete merely because the homepage and dashboard look
attractive. The core project, brief, job tracking, provider
handoff/import, asset library, entitlement and security workflows must
function.

------------------------------------------------------------------------

# 17. First implementation task for Claude Code

Start with the following sequence:

1.  Inspect the repository and report the detected stack.
2.  Identify existing code that should be preserved.
3.  Check current official documentation for the selected framework,
    database/auth solution and any provider integration being
    considered.
4.  Write `IMPLEMENTATION_PLAN.md` with phases, tasks, risks,
    dependencies and acceptance criteria.
5.  Confirm the recommended stack and identify any decisions that
    genuinely block progress.
6.  Implement the design system and responsive marketing site.
7.  Implement authentication and workspace isolation.
8.  Implement projects, brand kits, assets and creative briefs.
9.  Implement persisted generation jobs and local mock provider
    adapters.
10. Implement verified provider integrations or clearly labelled
    handoff/import workflows.
11. Implement subscriptions, entitlements and the credit ledger.
12. Add admin, monitoring, tests and deployment documentation.
13. Run all release gates and report what is complete, what is blocked
    and what remains.

### Required progress report after each phase

Report: - What was implemented. - Files/modules changed. - Database
migrations added. - Commands run and test results. - Screens/routes
available. - Environment variables still needed. - External provider
permissions or approvals still needed. - Known issues and next phase.

**Final engineering principle:** Build Adnivo as a trustworthy creative
production platform. Prioritize a working, secure and honest customer
journey over a large collection of unfinished features.
