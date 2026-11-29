# Security

## Implemented
- **AuthN**: verified email required; scrypt-hashed passwords (Better Auth); 7-day DB sessions; built-in rate limits (5/min on sign-in and sign-up, 3/min on password reset).
- **AuthZ**: server-side everywhere. Workspace isolation tested for projects, briefs, jobs, outputs, brand kits, assets, library, support. Roles enforced in services.
- **CSRF**: server actions (Next built-in origin checks) and an Origin check on cookie-authenticated upload routes.
- **Uploads**: magic-byte sniffing (MP4/MOV/WebM, PNG/JPG/WebP), SVG rejected, size caps, generated storage keys, private storage, `nosniff`, inline display only for rasters and video.
- **Webhooks**: HMAC signature over the raw body (constant-time compare), unique event ids, idempotent handlers, amounts taken from our catalogue.
- **Logging**: structured JSON; secret-like keys redacted, emails masked, errors logged by name only.
- **Headers**: nosniff, frame deny, referrer policy, permissions policy, COOP, HSTS on https.
- **Admin**: allow-listed AND verified emails (`ADMIN_EMAILS`), checked on every page and action, every sensitive read/write audited, no impersonation. Non-admins receive the not-found page with no admin content or navigation. Known limitation: because pages stream, the HTTP status for that not-found page is 200, not 404.
- **Secrets**: only in env; `.env*` ignored; CI fails if a real env file is tracked.

## Not done / needs work before launch
- Content-Security-Policy (needs nonce wiring).
- Malware scanning of uploads (`assets.scan_status` is always `not_scanned`).
- Shared rate-limit store (current one is per-process memory).
- Hosted error tracking and alerting.
- Private object storage with expiring signed URLs (local disk today).
- Account/data deletion is a **manual** support workflow, not self-service.
- Independent security review and a legal review of privacy/terms (drafts only).
- Dependency audit automation (Dependabot / `npm audit` in CI).

## Reporting
No public security contact is configured yet. Set one before launch.
