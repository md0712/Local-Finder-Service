# Database Schema

1. **User**: `name`, `email` (unique), `phone`, `password` (hashed), `role` (`customer|provider|admin`), `location` (GeoJSON Point, `2dsphere`), `isActive`.
2. **Provider**: `user` (ref User), `businessName`, `categories` (ref Category), `skills`, `experienceYears`, `hourlyRate`, `serviceRadiusKm`, `location` (`2dsphere`), `verificationStatus` (`pending|approved|rejected|suspended`), `workingHours`, `rating`, `totalEarnings`.
3. **Category**: `name`, `slug` (unique), `description`, `icon`, `isActive`.
4. **Service**: `provider` (ref Provider), `category` (ref Category), `title`, `description`, `price`, `priceType`, `durationMinutes`, `rating`.
5. **Booking**: `customer`, `provider`, `service`, `scheduledDate`, `timeSlot`, `serviceAddress`, `status`, `totalAmount`, `paymentStatus`, `statusHistory`.
6. **Review**: `booking` (unique ref), `customer`, `provider`, `service`, `rating` (1-5), `comment`, `isVisible`.
7. **Payment**: `booking`, `customer`, `provider`, `amount`, `platformCommission`, `providerPayout`, `razorpayOrderId`, `razorpayPaymentId`, `status`.
8. **Notification**: `recipient`, `type`, `title`, `message`, `isRead`.
9. **Message**: `conversationId`, `sender`, `recipient`, `content`, `isRead`.
10. **Favorite**: `customer`, `provider` (compound unique index).
