# Provider integrations

## Video (Adnivo Motion)
| Provider | Status | Notes |
|---|---|---|
| `manual_handoff` | Implemented | Generates nothing. Job ends in `needs_user_action`; user produces the video elsewhere and imports it. Imports are stored as `user_uploaded`, never `provider_generated`. |
| Google Vids | Not integrated | Public API for automated generation is UNVERIFIED. Must check official docs, OAuth scopes, quotas, export and commercial-use terms before any work. No scraping or UI automation. |

## Static design (Adnivo Design)
| Provider | Status | Notes |
|---|---|---|
| `manual_handoff` | Implemented | Generates nothing. Job ends in `needs_user_action`; user designs elsewhere and imports a PNG/JPG/WebP (25 MB max, magic-byte checked, SVG rejected). Stored as `user_uploaded`. |
| Canva | Not integrated | Connect/Apps SDK/Autofill capabilities, OAuth scopes, app review and commercial-use terms are UNVERIFIED. No scraping or UI automation. No "Continue in Canva" link is offered because no supported URL workflow has been verified. |

Campaign projects run a video job and a static job independently; the project is `completed` only once both have an output (`review` until then).

## Adapter contract
`src/modules/providers/types.ts`. Mock providers exist in tests only.

## Known gaps
- Credits are not reserved/consumed yet (ledger arrives with billing).
- Storage is a local-disk adapter (`.storage/`); replace with S3-compatible private storage + signed URLs before production.
- Uploads are buffered in memory (100 MB cap); move to streaming/presigned upload for production.
- No malware scanning of uploads.

## Uploads and storage (brand kits, library)
- Logos: PNG/JPG/WebP, 5 MB max, magic-byte validated, SVG rejected. Stored under generated keys; served only via `/api/assets/[id]/download` (auth + workspace-scoped, `nosniff`).
- `assets.scan_status` is always `not_scanned`: no malware scanner is integrated.
- Local-disk storage only; production needs private object storage with signed URLs.
- Library outputs inherit the provider labels above. Adnivo does not verify licensing of imported files.
