# Customer intake link rules

- Customer paid SMS requires an authenticated service-super-admin actor before any quota/write/send and proxy purpose verification; legacy unattributed reminder queues are no-ops, native drafts never record sending, and platform owner notifications validate stored consent and recipient separately.
- Bank forwarding is retired with an empty 410 before parsing; paste/token/raw-text registration reject without writes while manual receipts and customer claims retain their existing locked acknowledgement paths.

- PayApp snapshots server request time, consent policy, KST fixed day and exclusive expiry through the versioned reservation RPC; new-policy billing uses requested_day, legacy orders keep their original approval rules, and elapsed-time reopen limits never imply provider expiry or unlock an unresolved order.

- Reminder resend previews read only company-owned rows and share the sender's message builder; opening or cancelling a preview never sends SMS or reserves usage.

- Owner selected-item removal uses an authenticated security-invoker RPC locking the company request and matching draft; it removes only room quantity/disposal JSON, never catalog rows.

- Customer intake house links live in one `intake_requests` row (company-scoped RLS; each token SHA-256 indexed and AES-GCM encrypted); separate draft/submission JSON and shared destination snapshots commit through locked revision-checked service-only RPCs to one preassigned estimate ID, preventing cross-house and concurrent overwrite.
- Intake customer functions look up rows only by token hash; owner-scoped request preparation supplies text and a valid customer link to the gated native SMS composer using the current input phone, without file sharing or preparation dialogs; intake and visit composer opening never invokes a provider or records sending without separate owner confirmation.
- Intake and visit previews use versioned public image pointers in leaf SSR head metadata with absolute URLs; version query parameters do not alter token lookup, keeping existing customer links valid.
- Customer catalog edits use item_icons customer_* fields and authenticated platform-role checks before privileged access; customer_only rows are excluded from the ordinary company catalog and deletion only retires customer visibility, preserving historic estimates and images.
- Intake customer images use short-lived signed Storage URLs; submitted drafts snapshot Korean names and durable image routes into customItems so existing estimate views can render them after re-login.
- History merges company-owned rows by estimate ID; final, sheet-save and adjust_estimate_total revisions replace older copies; manual total adjustments keep saved line items and add only a 할인·조정 difference, writing draft and latest active terms in one revision-checked call, while intake resubmissions preserve owner edits.
- Unconverted submitted intake drafts are retired with estimate_drafts deletion markers and cancelled intake status, never by deleting requests or touching formal estimate_terms; existing tombstone synchronization keeps device lists consistent.

- Customer intake reuses Step1/Step2/Step3 and a single house-size fourth step; the owner visit estimate uses the existing full estimate flow and shared item catalog.
- Visit-estimate schedules live on intake_requests (visit_date/visit_time/visit_status) with column-level UPDATE grants; the home calendar reads them through useIntakeRequests, avoiding a second schedule table.

# Moved from root
- New company items are auto-classified offline by keyword rules in src/lib/item-classify.ts (no AI calls); group/rooms/keywords are stored in existing item_icons (subcategory_group + metadata) to avoid schema changes.
- Photo item recognition is two-stage: a cheap low-detail detect pass, then only ambiguous boxes are cropped (jpeg-js) and verified at high detail; thresholds live in src/lib/scan-rules.ts and user corrections go to scan_feedback as prompt hints, keeping credit use low.
- Scan geometry is stored in existing room_scans result JSON and rendered in the photo's natural coordinate space; missing outlines are not replaced by boxes, shelf tiers require complete confident internal shelf lines, and crop geometry maps back using exact JPEG crop bounds to avoid drift without altering catalog IDs.
- Live camera outlines run on-device through the shared src/lib/live-vision.ts singleton (WASM pinned to the installed MediaPipe version, magic_touch via InteractiveSegmenterLegacy), loaded once after the camera is ready; this keeps detection free of AI credits and the shutter is never auto-triggered or blocked.
- History retires only unconverted intake drafts through an owner-scoped locked RPC, leaving request snapshots and formal estimates or receipt-linked drafts intact; tombstones prevent device copies from reappearing.

- Request deletion uses the owner-scoped locked delete_intake_request RPC and soft markers; formal estimate/receipt-linked drafts are protected and audit snapshots are retained.
- Both contract-calendar readers use the shared calendar-visibility predicate (calendarReservationShown) after latest-version selection; this keeps the calendar and the estimate history from disagreeing about which reservations count.
- Request and calendar visits share useVisitEstimate plus owner-locked resume/finalize RPCs; owner-start markers prevent customer resubmission from overwriting edits and completion markers preserve records while hiding finished requests.
- Intake unread state changes only on detail review; DB triggers sync linked notification reads and successful estimate deliveries, while native composer sends require explicit owner confirmation and final saved drafts retain their request IDs.
- Ladder prices recompute via ladder-fee.ts only on edits in updateDraft, so opened estimates never change.
- Terms publishing preserves same-revision tokens and retries only a verified token-unique collision; the native SMS composer uses the returned persisted token, preventing stale links without weakening company scope.
- Owner room edits go by room ID via room-manage.ts (roomsCustomized), so items never follow names.
- Balance receipts from customer claims and bank evidence go through service-role-only SQL functions (claim_customer_balance, record_bank_receipt) under the same company+estimate advisory lock; bank evidence links 1:1 to an unlinked pending claim via linked_evidence_key, so concurrent paths create one receipt/notification without merging distinct bank transactions; record_bank_receipt_v2 also maps every path key and a whitespace-normalized bank-text evidence hash to one receipt in deposit_receipt_aliases (different bank event IDs stay separate, insufficient text goes to inbox review). getTermsLink exposes server-derived canClaimBalance/balanceClaimPending.
- Public sheet snapshots carry only picked items, each room card with an explicit normalized app-media icon; send, sheet-save and getTermsLink all pass through shared-item-repair (never truncated, owner-scoped chunked item_icons lookup for legacy gaps), so customer views never depend on the global icon registry or a company's full catalog.

- Onsite card bookings use separate terms request/confirmation fields and locked RPCs; confirmation never changes payment, and only terminal attestation completes it. Existing notification triggers dedupe requests by company/estimate.
- Subscription price lives only in subscription-price.ts; each payapp order stores its consented amount, notices match that order, and new registrations refuse non-current amounts, so price changes never re-bill old consents.
- Money/quantity inputs use formatThousands/parseThousands with onFormatted (display commas, stored digits).
- Route distance/duration use route-fields.ts (routeManualKey marks owner-entered values per coordinates so late auto-routing never overwrites them); customer and staff links overlay them from the latest estimate_drafts payload via route-latest.server.ts, because final saves do not rewrite terms snapshots.
- Trial start requires SMS phone verification (trial_phone_codes, service-only; start_verified_trial RPC; proxy /send-trial-code with trial-code-v1 capability); unverified profile phones are never used for trial identity, preventing repeated or blocked trials.

- VAT is an explicit draft vatAmount, added once by calcEstimate; applyVatPatch adjusts tax-inclusive totalOverride only by the VAT delta, preserving existing manual totals.
- 3.5-ton unit prices live in owner-scoped profiles.truck35_price and are copied to draft truck35Price on selection; require a configured price or transport override before saving, preserving historic quotes.

- Home recovery uses owner-scoped locked restore/list RPCs; clear only manual deletion markers, preserve receipts/archives/revocations, and protect restored rows from automatic re-purge.

- Customer request recovery uses an owner-locked RPC with explicit visit date/time; it preserves input, cancellation timestamps and ledgers, blocks completed/deposit-confirmed visits, and leaves draft tombstones intact to avoid inventing contracts or losing money.

- Home and contract-calendar visit visibility share intake-visit-visible; current status decides eligibility, while historical cancellation timestamps remain audit-only after explicit owner restoration.
