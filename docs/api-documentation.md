# API Documentation

Base URL: `/api`

## Auth
- `POST /auth/register` — Register customer or provider
- `POST /auth/login` — Login & receive JWT
- `POST /auth/logout` — Clear auth cookie
- `GET /auth/me` — Current user & provider profile
- `POST /auth/forgot-password` — Request password reset token
- `POST /auth/reset-password/:token` — Reset password

## Users
- `GET /users/profile` | `PUT /users/profile` | `DELETE /users/account`
- `GET /users/favorites` | `POST /users/favorites/:providerId`

## Providers & Services
- `POST /providers/register` | `GET /providers` | `GET /providers/nearby` | `GET /providers/:id`
- `PUT /providers/profile` | `PUT /providers/availability`
- `GET /services` | `GET /services/my-services` | `GET /services/:id` | `POST /services` | `PUT /services/:id` | `DELETE /services/:id`
- `GET /categories` | `POST /categories` | `PUT /categories/:id` | `DELETE /categories/:id`

## Bookings, Reviews, Payments
- `POST /bookings` | `GET /bookings/my-bookings` | `GET /bookings/:id` | `PUT /bookings/:id/status` | `PUT /bookings/:id/cancel`
- `POST /reviews` | `GET /reviews/provider/:providerId` | `GET /reviews/my-reviews`
- `POST /payments/create-order` | `POST /payments/verify` | `GET /payments/history`

## Notifications, Messages, Locations, Admin
- `GET /notifications` | `PUT /notifications/:id/read` | `PUT /notifications/read-all`
- `GET /messages/conversations` | `GET /messages/:peerId` | `POST /messages`
- `GET /locations/geocode` | `GET /locations/reverse`
- `GET /admin/dashboard` | `GET /admin/users` | `GET /admin/providers` | `PUT /admin/providers/:id/verify` | `GET /admin/bookings` | `GET /admin/reports`
