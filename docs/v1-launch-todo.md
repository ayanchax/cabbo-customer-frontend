# Cabbo V1 Launch TODO

This is the working checklist for shipping Cabbo V1. Keep detailed reasoning and product decisions in [cabbo-v1-launch-roadmap.md](./cabbo-v1-launch-roadmap.md); use this file for daily execution and progress tracking.

## Focus Rules

- Work from top to bottom unless a task is blocked.
- Finish and verify one vertical slice before starting another.
- A feature is complete only after its happy path, error states, responsive behavior, and API integration are tested.
- Do not add V2 work while a required V1 item remains incomplete.
- Record a short blocker beneath any item that cannot progress.

## Next Coding Priority

The customer-frontend feature coding and local QA P0/P1 cleanup are complete.
The dev stack is now online with the customer frontend on Render at
`https://app.dev.cabbo.co.in` and the backend on Railway at
`https://api.dev.cabbo.co.in`. End-to-end dev smoke testing is currently
blocked on Twilio compliance review and SMS-capable sending number activation.
While that external dependency is pending, the next useful coding priority is
the Admin/Ops MVP needed for launch support.

Recommended order:

1. Start the Cabbo Admin/Ops MVP frontend while Twilio compliance is blocked.
2. Finish dev smoke testing for OTP, payment, booking, cancellation, refund,
   profile, and legal-page flows after SMS sending is available.
3. Repeat the release QA smoke across local hourly rental, airport transfers,
   and outstation on the dev deployment.
4. Verify remaining security/privacy and production-readiness gates.
5. Prepare the production smoke checklist and launch-day support coverage.

## 1. Customer Frontend Coding - Core Booking Flows

### Shared search and date-time

- [x] Fix SearchCard loading behavior while previous suggestions are visible.
- [x] Prioritize user-selected recent places for an empty query.
- [x] Persist, reorder, and deduplicate recent places by `place_id`.
- [x] Add API failure/offline fallback to recent places.
- [x] Make current-location selection user-triggered, freshness-aware, and resilient to GPS accuracy jitter.
  - Cache the canonical reverse-geocoded place separately from the raw browser position reading.
  - Reuse the cached address only when Haversine distance remains within an accuracy-aware 25-75 metre threshold.
- [x] Make `InlineDateTimePicker` controlled and restorable.
- [x] Prevent restored date/time values from being overwritten by defaults.
- [x] Verify earliest-start and empty-slot-day behavior.
- [x] Display trip dates in the booked trip timezone across UI and emails.
  - Frontend `RideTimings` now prefers the booking/search timezone over the viewer's current timezone.
  - Backend email timezone rendering was verified separately.

### Outstation booking

- [x] Load and enforce state-specific outstation constraints.
- [x] Implement V1 round-trip-only route behavior.
- [x] Add up to the configured maximum number of ordered hops.
- [x] Support adding, editing, removing, and reordering hops.
- [x] Collect departure and return date/time within configured limits.
- [x] Complete passenger and luggage preferences.
- [x] Complete origin, destination, date/time, passenger, and luggage flows.
- [x] Complete ride search, option comparison, and no-results handling.
  - Includes no-suitable-rides recovery, backend-driven best-match labeling, and roof-carrier differentiation on option cards.
- [x] Display fare breakdown, inclusions, exclusions, and overage rules.
- [x] Integrate payment and booking confirmation.
- [x] Complete outstation booking-detail display.

## 2. Customer Frontend Coding - Shared Customer Experience

### Home

- [x] Add brand feature highlights on the Home page using curated Cabbo illustrations.
  - Keep the booking search card as the primary home action.
  - Use a horizontal mobile rail and responsive grid on larger devices.
  - Lazy-load feature images and show a per-card loading spinner.
- [x] Add a mobile-only Cabbo brand signature at the end of Home content.
  - Uses `#RideWithCabbo`, the Cabbo cab mark, and the V1 trust words: Reliable, Simple, Safe.

### My Trips

- [x] Build Upcoming, Ongoing, and Past tabs.
- [x] Show trip type, route summary, start time, status, fleet, and booking ID.
- [x] Add loading, empty, error, refresh, and pagination states.
- [x] Open the correct booking-detail page from each trip.
- [x] Preserve the selected tab during navigation where practical.
- [x] Route every trip card to the canonical booking-detail page regardless of status.
  - Booking-detail pages own status-specific presentation for active, cancelled, disputed, and stale-past bookings.
- [x] Use bucket-specific paginated trip feeds for Upcoming, Ongoing, and Past.
- [x] Treat backend `TRIP_NOT_FOUND` responses as empty trip states instead of hard errors.
- [x] Show subtle final fare context on trip cards without making My Trips feel like a payment page.
- [x] Explain non-obvious trip statuses such as disputed trips and past trips whose operational status is still pending.
- [x] Sort trip cards by start time according to the backend feed order so
  upcoming trips show nearest upcoming first.

### Booking details

- [x] Add backend-provided occurrence labels to booking-detail headers.
  - Supports Upcoming, Ongoing, Completed, Cancelled, and Past presentation.
  - Uses semantic color mapping while keeping readable text labels.
  - Ongoing trip labels show a subtle live pulse indicator.
- [x] Adapt booking-detail copy for active versus past trips across supported features.
  - Uses future-facing pickup and amenity copy for upcoming confirmed trips.
  - Uses neutral historical copy for past, completed, and cancelled trips.
- [x] Add shared status-aware driver-payment display across booking details.
    - Shows `Pay to driver` only for active trips with an outstanding balance.
    - Shows `Paid to driver` only for completed/closed trips with a settled balance.
    - Shows `Balance status pending` for stale or inconsistent past-trip records.
    - Shows `Payment under review` for disputed trips and no driver-payment prompt for cancelled trips.
- [x] Show a pending balance marker for past-active trips whose operational status was not closed correctly by Cabbo operations team.
  - Keeps stale records transparent without changing the booking navigation flow.
- [x] Add status-aware read-only fare-summary sections across booking details.
  - Always retains fare breakdown, inclusions/exclusions, and backend fare disclaimers as the booking record.
  - Supports structured inclusion/exclusion items with customer-friendly descriptions and backward-compatible string-array rendering for older booking records.
  - Uses designated inclusion/exclusion icons for known structured labels and falls back to check/X where no label-specific icon exists.
  - Hides overage rates for cancelled trips.
  - Shows refund/cancellation policies for upcoming, ongoing, cancelled, and disputed trips.
  - Hides refund/cancellation policies for completed/closed and generic past trips.
- [x] Add a cancelled-trip refund summary to booking-detail pages.
  - Render it only when the trip is cancelled and backend refund details are available.
  - Show refund amount, refund status, refund method/source, initiation date, and expected settlement timeline when provided.
  - Handle pending, processed, failed, not-applicable, and missing-refund-detail states.
  - Keep the fare breakdown as the original booking record while making the refund summary the primary financial status for cancelled trips.
  - Support actions for delayed or failed refunds are tracked under booking-detail operational sections.
- [x] Show exact trip-timezone refund/cancellation cutoff datetimes for newly created bookings where backend policy text includes concrete cutoffs.
  - Older saved booking records can continue showing legacy relative policy text.
- [x] Add a disputed-trip blocked state to booking-detail pages.
  - Show a clear feedback panel explaining that disputed trips are handled offline by Cabbo support.
  - Hide customer self-service edit, refund, and payment actions while the dispute is active.
  - Keep the booking-detail header and booking ID visible for reference while replacing normal detail sections with the blocked state.
- [x] Add customer-initiated cancellation for eligible upcoming booking details.
  - Show cancellation only for customer-cancellable upcoming bookings.
  - Use customer-friendly cancellation reason options with an `Other` path.
  - Submit only customer-safe cancellation fields: reason and `customer_cancelled` cancellation sub-status.
  - Link customers to the refund/cancellation policy section before confirmation.
  - Refresh or update the booking detail into cancelled state after success.
  - Let backend own policy evaluation, refund eligibility, and refund processing.
- [x] Add customer trip rating for successfully completed trips.
  - Render only for completed/closed bookings that are eligible for review.
  - Submit rating through `/trips/reviews/{booking_id}/submit-review`.
  - Capture required 1-5 overall rating and optional feedback.
  - Keep detailed experience fields optional for V1 to avoid making review submission feel heavy.
  - Place the review as a separate booking-detail section after driver/cab details instead of embedding it inside the driver card.
  

### Booking-detail operational sections

- [x] Backend returns the customer-safe driver DTO.
- [x] Render the safe driver profile, contact action, cab details, and rating.
- [x] Show actual assigned vehicle signals on the driver card.
  - Includes registration number, color, capacity, roof-carrier availability, and a free-upgrade trust message when Cabbo upgrades the booked preference at no extra charge.
  - Falls back to detecting allowed free upgrades from booked preferred cab category versus assigned driver cab category if backend upgradation information is unavailable.
- [x] Gracefully handle missing optional driver fields and an unassigned driver.
- [x] Render driver contact and coordination hints according to trip state.
  - Shows pre-pickup coordination copy only for upcoming trips with contact available.
  - Keeps ongoing trips contactable without showing pre-pickup copy after the ride has started.
- [x] Add Call Cabbo and WhatsApp support actions.
- [x] Prefill support messages with only the booking ID and necessary context.
- [x] Resolve customer support contacts from backend routing instead of hardcoding support numbers.
- [x] Place Help consistently across booking details, with status-aware placement for normal, cancelled, and disputed trips.
- [x] Implement add-once, read-only special requests.
- [x] Enforce special-request status, length, sanitization, and add-once rules in the backend.
- [x] Update `edit-trip-rationale.md` after special-request behavior is implemented.
- [x] Verify these operational sections across airport, hourly rental, and outstation booking-detail pages.


### Customer account
- [x] Customer-safe DTO used in backend to get customer profile.
- [x] Build the customer profile page using the V1 scope documented in `customer-profile-rationale.md`.
- [x] Show customer name, verified phone number, email state, and profile picture.
- [x] Show account history signals such as joined date and number of Cabbo trips when provided by the backend.
- [x] Support customer name update.
- [x] Support adding an email when missing and triggering the email verification flow.
- [x] Show email verification status without allowing casual email edits after email is added.
- [x] Allow customers with unverified email to resend the verification email through `/customer/email-verification/initiate`.
- [x] Add email verification landing route `/verify-email` that reads `ep`, `id`, and `token` query params and calls the backend verification endpoint.
  - Handles success, already-verified, invalid/expired-link, and verification-failed states with customer-friendly copy.
- [x] Support profile picture upload/overwrite from the avatar.
- [x] Defer DOB, gender, and emergency contact editing from the V1 frontend.
- [x] Show support/legal links.
- [x] Add logout confirmation.
- [x] Clear customer authentication and customer-specific cached data on logout.
  - Centralized client-side logout cleanup in `src/api/logout.js`.
  - Manual logout clears React Query cache, seeds `["isLoggedIn"]` as `false`, and replaces history with the Login route.
- [x] Invalidate the backend session where supported.
- [x] Allow OTP login recovery when the browser has lost its local token but the backend still has a stale active bearer token.
  - Backend clears the stale stored token only when the client cannot present the matching active token.
  - Matching active client/server tokens still return `ALREADY_LOGGED_IN` to preserve the single-session rule.
  - Consent-based switching is implemented; see [consent-based-device-switching.md](./consent-based-device-switching.md).
- [x] Replace navigation history when returning to login.
- [x] Render backend-provided legal/support links from `/legal/pages`.
- [x] Render backend-provided legal Markdown pages by slug with version and effective date.
- [x] Auto-link URLs and email addresses inside legal Markdown content without rendering raw HTML.
- [x] Show Terms and Privacy links during login/onboarding through a shared legal agreement statement.
- [x] Link fare breakdowns to the Fare and Charges Policy.
- [x] Link trip-specific refund/cancellation policy sections to the full Cancellation and Refund Policy.
- [x] Link booking-detail support cards to the Help and Support page.
- [x] Render backend-provided public company identity in customer-facing places.
  - Show a compact operated-by line on Login and Onboard.
  - Show a subtle expandable Company details section in Profile.
  - Fetch registration details only when the Profile company section is opened.

## 3. Payment and Booking Integrity - Integration And Backend Verification

- [x] Keep fare and payment calculations backend-authoritative.
- [x] Verify payments on the backend.
- [x] Make duplicate payment and confirmation requests idempotent.
- [x] Preserve confirmed booking state across refresh and navigation.
- [x] Keep failed payments retryable from the pre-confirmation page.
- [x] Clean temporary trips through the failure API and scheduled cleanup.
- [x] Re-test success, failure, retry, duplicate callback, refresh, and abandoned-payment scenarios in local development.
- [x] Repeat payment smoke test on the dev deployment before production release.
- [x] Confirm refund and cancellation behavior matches customer-facing policy text.
- [x] Keep cancellation refund calculation and eligibility backend-authoritative.
- [x] Persist one active refund record per trip and prevent duplicate refund initiation.
- [x] Process pending, initiated, and failed refunds through a scheduled backend refund job.
- [x] Retry refund initiation after payment settlement when the payment provider was not ready earlier.
- [x] Notify customers immediately when the provider returns a processed refund, otherwise notify after the scheduler observes processed status.
- [x] Keep processed refunds immutable and exclude them from future refund scheduler runs.

## 4. Admin Frontend And Operations Coding

- [x] Provide authenticated admin access.
- [x] Build a filterable trip list and trip-detail view.
- [x] Separate customer-safe and internal data views.
- [x] Support driver assignment and reassignment.
- [x] Support operational trip-status updates.
- [x] Show admin-friendly status-transition rejection durations using the highest readable time unit instead of raw minutes only.
- [x] Display payment state, customer contact, and special requests.
- [x] Support internal operational notes.
- [x] Document the driver-assignment process.
- [x] Document cancellation and refund operations.
- [x] Define the support escalation process and owner.
- [x] Define the production incident-response owner.

## 5. Legal, Privacy, And Support - Non-Coding Launch Work

- [x] Add customer-facing legal/support page routes and link them from Profile.
- [x] Publish reviewed Terms of Service.
- [x] Publish a reviewed Privacy Notice.
- [x] Publish Cancellation and Refund Policy.
- [x] Publish Fare, Payment, Toll, Parking, and Additional-charge Policy.
- [x] Publish Grievance Redressal and Contact Information.
- [x] Publish Safety and Acceptable-use Guidelines.
- [x] No Cookie Notice required for V1 because Cabbo does not use non-essential cookies; local-storage usage is covered in Privacy Policy.
- [x] Include legal entity, contact, version, and effective-date information.
- [x] Store legal documents as immutable, versioned content.
- [x] Defer accepted terms/privacy version tracking from V1 and document the future path in `legal-pages-rationale.md` and `backlogs.md`.
- [x] Defer counsel-led aggregator/state requirement review from V1; track as legal hardening in `backlogs.md`.
- [x] Verify customer-care phone and WhatsApp channels are operational.
- [x] Document V1 account deactivation, suspension, retention, and deletion-request handling in legal content.

## 6. Security And Privacy Gate - Engineering Review

- [x] Use a customer-safe driver response model.
- [x] Audit all customer-facing API responses for internal or sensitive fields.
- [x] Verify authorization on every booking detail and mutation endpoint.
- [x] Verify OTP, search, support, and mutation rate limits.
- [x] Verify backend input validation and frontend output encoding so that no dangerously set html exist.
- [x] Remove secrets from frontend environment variables and bundles.
- [x] Verify authentication, session expiry, and logout behavior.
  - Centralized stale-session handling in the API client for protected API responses returning `401` with `UNAUTHORIZED`.
  - Excluded the `/customer/profile/is-logged-in` auth-check endpoint from global stale-session logout handling so route guards can own normal public/protected redirects.
  - Shared a single React Query client between `main.jsx`, manual logout, and the API interceptor so auth cache cleanup is consistent.
- [x] Verify stale-session login recovery for missing/mismatched client bearer tokens without weakening valid active-session blocking.
- [x] Redact personal, authentication, and payment data from logs.
- [x] Remove development logs containing personal or payment data.

## 7. Release Testing - QA Checklist

Run the complete matrix for local hourly rental, airport pickup, airport drop-off, and outstation.

Local customer-frontend QA completed on 2026-07-06. All P0 and P1 defects found
in the local pass were resolved before moving to dev/staging smoke.

- [x] Search, classification, and preference persistence.
  - Fixed recent-suggestion promotion when selecting cached suggestions.
- [x] No-results and API-error behavior.
- [x] Ride selection and fare presentation.
- [x] Payment success, failure, and retry.
  - Invalidated My Trips feed after successful payment confirmation so newly
    confirmed bookings appear immediately.
- [x] Booking confirmation, refresh, and deep links.
  - Booking detail now shows a specific trip-not-found state for backend
    `TRIP_NOT_FOUND` responses.
  - Booking detail pages reset scroll on route changes.
- [x] Upcoming, ongoing, completed, and cancelled trip presentation.
  - Preserved backend feed order for trip cards so upcoming trips render nearest
    upcoming first.
- [x] Driver assignment and unassigned-driver states.
- [x] Support actions and special-request submission.
  - Non-cost-impacting booking edits patch the booking-detail cache without
    heavy refetch flicker.
- [x] Cancellation and refund presentation.
- [x] Mobile, tablet, and desktop layouts.
  - Fixed logout-confirmation scroll on wide profile layouts.
  - Fixed ride-results scroll reset after search-result rendering.
- [x] Keyboard navigation and visible focus.
- [x] Accessible names, readable errors, adequate contrast, and no text overflow.
- [x] Loading, empty, offline, and degraded-network states.
  - Added a subtle ride-search skeleton during the brief Find rides handoff on local hourly rental, airport transfers, and outstation flows.
- [x] Cross-browser smoke test on supported browsers.

## 8. Production Readiness - DevOps And Operations

- [x] Configure the production domain and TLS.
- [x] Verify production frontend and backend environment configuration.
- [x] Verify database backups and perform a restore drill.
- [x] Restrict production database inbound access to backend outbound IPs only, if the backend host provides stable/static outbound IPs.
  - For Railway, enable Static Outbound IPs before production if needed and add those `/32` IPs to the Aiven allowlist.
  - Do not treat the open dev database allowlist as a launch blocker while credentials, TLS, and least-privilege users are in place.
- [x] Enable production error monitoring and alerts.
- [x] Verify API error logging with sensitive-data redaction.
- [x] Verify dev route refresh and deep-link hosting configuration on Render using `/* -> /index.html`.
- [x] Verify production route refresh and deep-link hosting configuration.
- [x] Run database migrations against a production-like environment.
- [x] Complete initial development environment deployment rehearsal:
  - customer frontend dev on Render
  - backend dev on Railway
  - Aiven dev MySQL
  - dev custom domains and TLS
- [x] Complete end-to-end development smoke test using production-like configuration.
- [x] Prepare a rollback plan for frontend, backend, and database changes.
- [x] Prepare launch-day support coverage and escalation contacts.

## 9. Launch Approval - Business Go/No-Go

- [x] All required V1 items above are complete or explicitly accepted as launch risks.
- [x] No open P0 defects.
- [x] P1 defects have an owner and documented launch decision.
- [x] Legal and operational owners have approved launch readiness.
- [x] Payment, booking, support, driver assignment, cancellation, and refund flows pass staging checks.
- [x] Production smoke test checklist is ready.
- [x] Go/no-go decision is recorded.

## 10. Launch Day - Deployment And Monitoring

- [x] Deploy backend and run required migrations.
- [x] Deploy frontend.
- [x] Run production smoke tests for every trip type.
- [x] Complete one controlled end-to-end real payment and booking test.
- [x] Verify confirmation email content, dates, timezone, and links.
- [x] Verify admin visibility and driver assignment.
- [x] Verify support phone and WhatsApp actions.
- [x] Monitor errors, payment webhooks, bookings, and latency.
- [x] Record and triage launch issues.


LAUNCHED ON 22ND AUGUST 2026 with all pre-requisites fulfilled.


## Deferred Beyond V1

Deferred product work, for example - **Book a ride for someone else**, is maintained
centrally in [backlogs.md](./backlogs.md). These items are not launch blockers.
