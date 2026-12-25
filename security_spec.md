# IATA PTFS Security Specification (Phase 0 TDD)

## 1. Data Invariants
- Owner/General Manager (`isAdmin()`) requires verified Google Sign-In matching `ahmedimk058@gmail.com` (`email_verified == true`) or membership in `/admins/{uid}`.
- Airline Managers (`isAirlineManagerFor(airlineCode)`) require verified Google Sign-In bound in `/airlineMembers/{uid}` via a valid `/airlineCodes/{opsCode}` document created by Admin.
- Secret operating codes (`/airlineCodes/{opsCode}`) can NEVER be listed by visitors or airline managers and are NEVER stored on public `/airlines/{iataCode}` documents.
- Private violations (`/violations/{violationId}`) can ONLY be read by Admin or the penalized airline manager; public directory displays only the aggregate `violationCount` on `/airlines/{iataCode}`.
- Support requests (`/supportRequests/{trackingCode}`) can NEVER be listed publicly; only Admin can list/reply/delete, while a sender can fetch a single record using its exact tracking code.
- Tickets (`/tickets/{pnr}`) can NEVER be listed publicly; anyone with an exact 6-char PNR can `get` or cancel their ticket, updating `/stats/network` atomically.
- Every `create` and `update` passes a standalone `isValid[Entity]` blueprint enforcing exact required/allowed keys, types, regexes, and size bounds.
- Every ID path variable passes `isValidId()` on single-document operations.

## 2. The "Dirty Dozen" Attack Payloads (All Must Yield PERMISSION_DENIED)
1. **Unverified Admin Email Spoof**: User with `email: 'ahmedimk058@gmail.com'`, `email_verified: false` attempts write to `/rules/r1`.
2. **Ghost Field Injection on Application**: Visitor creates `/applications/app1` with extra `approved: true` field.
3. **Self-Approved Application**: Visitor creates `/applications/app1` with `status: 'approved'`.
4. **Public Operating Code Scraping**: Visitor runs `list` on `/airlineCodes`.
5. **Cross-Airline Flight Hijack**: Airline Manager for `QR` attempts `update` or `delete` on a `SV` flight.
6. **Airline Code Tamper on Flight Update**: Airline Manager for `QR` attempts changing `airlineCode` from `QR` to `SV` during flight update.
7. **Violation Reason Leak**: Visitor or `SV` manager runs `get`/`list` on a `QR` violation document.
8. **Airline Self-Deleting Violation**: `QR` manager attempts `delete` or modifying `reason`/`penalty` on their own violation.
9. **Public Support Inbox Scraping**: Visitor runs `list` on `/supportRequests`.
10. **Forged Admin Reply on Support Creation**: Visitor creates `/supportRequests/SUP-1234` with `status: 'replied'` and `adminReply: 'ok'`.
11. **ID Poisoning Attack**: Attacker creates `/flights/` with a 500-char invalid ID containing spaces/symbols.
12. **Public Ticket Scraping**: Visitor runs `list` on `/tickets`.
