# System Requirements

## Functional Requirements
1. **Authentication & Authorization**: JWT + HTTP-only cookies, `bcryptjs` password hashing, role-based access control (`customer`, `provider`, `admin`), password reset flow.
2. **Geospatial Search**: GeoJSON `Point` coordinates with `2dsphere` index, Haversine distance calculation, browser geolocation + manual address fallback.
3. **Booking Lifecycle**: `Pending` → `Accepted` → `Confirmed` → `In Progress` → `Completed` (or `Rejected`/`Cancelled`) with slot-conflict prevention.
4. **Payments**: Razorpay order creation and backend HMAC-SHA256 signature verification, configurable platform commission.
5. **Real-Time Communication**: Socket.IO private chat and instant notification delivery.

## Non-Functional Requirements
- Helmet security headers, CORS allowlist, express-rate-limit, input validation via `express-validator`.
- Responsive Tailwind CSS UI for desktop, tablet, and mobile viewports.
