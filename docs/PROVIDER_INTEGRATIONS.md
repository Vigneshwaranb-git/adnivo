# Provider integrations

## Video (Adnivo Motion)
| Provider | Status | Notes |
|---|---|---|
| `manual_handoff` | Implemented | Generates nothing. Job ends in `needs_user_action`; user produces the video elsewhere and imports it. Imports are stored as `user_uploaded`, never `provider_generated`. |
| Google Vids | Not integrated | Public API for automated generation is UNVERIFIED. Must check official docs, OAuth scopes, quotas, export and commercial-use terms before any work. No scraping or UI automation. |

## Static design (Adnivo Design)
Canva: not integrated; capabilities and app-review requirements unverified. Planned for Phase 5 as handoff/import.

## Adapter contract
`src/modules/providers/types.ts`. Mock providers exist in tests only.

## Known gaps
- Credits are not reserved/consumed yet (ledger arrives with billing).
- Storage is a local-disk adapter (`.storage/`); replace with S3-compatible private storage + signed URLs before production.
- Uploads are buffered in memory (100 MB cap); move to streaming/presigned upload for production.
- No malware scanning of uploads.
