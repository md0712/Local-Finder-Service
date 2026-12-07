# System Architecture

```
[React + Vite Frontend (5173)]
   ├── REST API (Axios + JWT) ──▶ [Express.js API Server (5000)]
   └── WebSockets (Socket.IO) ──▶ [Socket.IO Server (5000)]
                                         │
                                         ▼
                               [MongoDB / Mongoose]
                               (GeoJSON 2dsphere)
```

- **Frontend**: Context API (`AuthContext`, `LocationContext`, `BookingContext`, `SocketContext`, `NotificationContext`) + modular service layer.
- **Backend**: Layered architecture (`routes` → `middleware` → `controllers` → `services` → `models`).
