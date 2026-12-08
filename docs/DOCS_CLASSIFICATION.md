# Documentation visibility classification

Classified during W2 from file purpose and intended audience. Internal files are moved to the separate local-only `internal` repository; no private document content is copied into this table.

| Document or group                                                         | Visibility     | Reason                                                                                                                                      |
| ------------------------------------------------------------------------- | -------------- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| `00-product-brief.md` through `20-email-resend.md`                        | Public         | Product requirements, architecture, API behavior, accessibility, contributor/operations guidance suitable for the public source repository. |
| `CHANGES.md`                                                              | Public         | Public project change history.                                                                                                              |
| `combined-migration-0001-0017.sql`                                        | Public         | Database schema history; equivalent migrations are already in the public repository.                                                        |
| `free-tier-limits.md`                                                     | Public         | Public service capability and cost assumptions.                                                                                             |
| `perf/play-before.md`, `perf/play-after.md`                               | Public         | General performance measurements and implementation notes.                                                                                  |
| `seo/implementation-report.md`                                            | Public         | Public SEO implementation summary.                                                                                                          |
| `seo/lighthouse/*`                                                        | Public         | Public-page Lighthouse artifacts and explanatory notes.                                                                                     |
| `adr/0000-recon.md`                                                       | Public         | Architecture and repository facts verified from the public clone; contains no credentials.                                                  |
| `backup-restore.md`                                                       | Internal       | Recovery procedure is operational and could expose service-specific recovery details.                                                       |
| `legacy-db-import.sql`, `legacy-db-migration.md`, `legacy-db-prepare.sql` | Internal       | Legacy migration and import procedures may depend on non-public historical database state.                                                  |
| `PROD_REPORT.md`                                                          | Internal       | Production audit/reporting document.                                                                                                        |
| `RUNBOOK.md`                                                              | Internal       | Operational incident and maintenance instructions.                                                                                          |
| `secret-rotation.md`                                                      | Internal       | Credential rotation procedures.                                                                                                             |
| `storage-migration.md`                                                    | Internal       | Storage migration operations and data-handling procedure.                                                                                   |
| `urgent-track-removal.md`                                                 | Internal       | Takedown/incident response procedure.                                                                                                       |
| `GEET_OWNER_TASKS.md`                                                     | Internal       | Owner-specific actions and verification checklist.                                                                                          |
| `phases/*`                                                                | Public archive | Historical product/build plan retained for project context after its outdated instructions were corrected in W1.                            |

Gitleaks: unavailable in this workspace (`gitleaks` executable not found). Secret scanning is UNVERIFIED; no scan output or document values were recorded.
