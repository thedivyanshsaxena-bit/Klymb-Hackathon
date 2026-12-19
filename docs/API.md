# MediQueue REST API & Socket.IO Reference

Base URL: `http://localhost:5000/api`

All responses follow a consistent JSON envelope:

- **Success:** `{ "success": true, "data": { ... } }`
- **Error:** `{ "success": false, "error": { "code": "...", "message": "...", "details": [...] } }`

Protected routes require header:
`Authorization: Bearer <JWT_TOKEN>`

---

## 1. System Health
| Method | Endpoint | Auth | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/health` | Public | Server uptime and live MySQL connection status |

## 2. Authentication (`/auth`)
| Method | Endpoint | Auth | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/auth/register` | Public | Register a new **patient** account (staff cannot self-register) |
| `POST` | `/auth/login` | Public | Authenticate user and receive JWT + safe profile |
| `GET` | `/auth/me` | Any | Get authenticated user and role profile |
| `PATCH` | `/auth/profile` | Any | Update own profile details |
| `PATCH` | `/auth/password` | Any | Change own password |

## 3. Departments & Slots (`/departments`)
| Method | Endpoint | Auth | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/departments` | Any | List active departments with live crowd badge |
| `GET` | `/departments/:id` | Any | Get department details and doctors |
| `GET` | `/departments/:id/slots` | Any | Dynamic available booking slots (`?date=YYYY-MM-DD&doctorId=`) |

## 4. Appointments (`/appointments`)
| Method | Endpoint | Auth | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/appointments` | Patient / Receptionist | Transactional appointment booking + auto token issuance |
| `GET` | `/appointments/my` | Patient | List authenticated patient's appointments |
| `GET` | `/appointments` | Receptionist / Admin | List hospital appointments with filters |
| `PATCH` | `/appointments/:id/cancel` | Owner / Staff | Cancel appointment and associated booked token |

## 5. Queue & Tokens (`/queue`)
| Method | Endpoint | Auth | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/queue/my-active` | Patient | Patient's active tokens with position & explainable wait range |
| `GET` | `/queue/my-history` | Patient | Patient's past/completed tokens |
| `POST` | `/queue/walk-in` | Patient | Self-request walk-in token (walk-in-enabled departments only) |
| `GET` | `/queue/department/:departmentId` | Staff / Admin | View live ordered department queue |
| `GET` | `/queue/tokens/:tokenId/events` | Owner / Staff | View token lifecycle timeline |
| `PATCH` | `/queue/tokens/:tokenId/status` | Staff | Transition status (`waiting`, `called`, `in_consultation`, `completed`, `cancelled`, `no_show`) |
| `PATCH` | `/queue/tokens/:tokenId/priority` | Staff | Staff-verified priority override (mandatory reason, audited) |

## 6. Doctor Workspace (`/doctors`)
| Method | Endpoint | Auth | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/doctors/me/appointments` | Doctor | Doctor's assigned appointments |
| `GET` | `/doctors/me/queue` | Doctor | Doctor's department queue |
| `PATCH` | `/doctors/me/availability` | Doctor | Update availability (`available`, `busy`, `on_break`, `offline`) |

## 7. Receptionist Desk (`/reception`)
| Method | Endpoint | Auth | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/reception/patients` | Receptionist / Admin | Search patients by name, email, or phone |
| `POST` | `/reception/walk-in` | Receptionist / Admin | Register walk-in patient (new or existing) and issue atomic token |

## 8. Notifications (`/notifications`)
| Method | Endpoint | Auth | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/notifications` | Any | List persisted notifications + unread count |
| `PATCH` | `/notifications/:id/read` | Owner | Mark notification as read |
| `PATCH` | `/notifications/read-all` | Owner | Mark all notifications as read |

## 9. Emergency Nearby Hospital Finder (`/emergency`)
Rate-limited public safety endpoints. Coordinates are **never** stored in MySQL.

| Method | Endpoint | Auth | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/emergency/nearby-hospitals` | Public | Query `?lat=&lng=&radius=5000&q=` (Google Places or OSM Overpass) |
| `GET` | `/emergency/geocode` | Public | Query `?q=<city or area>` (server-side Nominatim lookup) |

## 10. Admin Analytics & Management (`/admin`)
| Method | Endpoint | Auth | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/admin/crowd-heatmap` | Admin / Receptionist | Live department crowd levels (`LOW`, `MEDIUM`, `HIGH`) |
| `GET` | `/admin/overview` | Admin | KPI totals for patients, appointments, tokens, and average wait |
| `GET` | `/admin/rush-prediction` | Admin | Transparent statistical hourly rush forecast (60-day average) |
| `GET` | `/admin/staff-suggestions` | Admin | Human-in-the-loop staffing review prompts |
| `GET` | `/admin/no-show-analysis` | Admin | Department-wise no-show rates (30d) and 14d trend |
| `GET` | `/admin/analytics` | Admin | Token distribution, peak hours, and avg wait by department |
| `GET` | `/admin/departments` | Admin | List all departments (active & paused) with counts |
| `POST` | `/admin/departments` | Admin | Create department (operating hours, thresholds, walk-in flag) |
| `PATCH` | `/admin/departments/:id` | Admin | Update department configuration |
| `GET` | `/admin/users` | Admin | List users with optional `role`, `status`, and `search` filters |
| `POST` | `/admin/users` | Admin | Create staff account (`doctor`, `receptionist`, `admin`) |
| `PATCH` | `/admin/users/:id` | Admin | Update active status or staff assignment (blocks self-deactivation) |
| `GET` | `/admin/audit-logs` | Admin | Paginated, filterable audit logs (`page`, `limit`, `action`, `entityType`, `search`) |

---

## 11. Socket.IO Events

Connect with `auth: { token: "<JWT>" }`. The server validates the JWT and joins least-privilege rooms:
- `user:<userId>` — personal alerts and token updates
- `dept:<departmentId>` — doctors, receptionists, and patients with active tokens in that department
- `role:admin` — hospital-wide crowd updates

| Event | Direction | Description |
| :--- | :--- | :--- |
| `dept:subscribe` | Client → Server | Receptionist/Admin switches active department room |
| `dept:unsubscribe` | Client → Server | Leaves department room |
| `queue:updated` | Server → Client | Emitted when a department queue changes |
| `token:updated` | Server → Client | Emitted to the owning patient when their token changes |
| `notification:new` | Server → Client | Pushes a newly persisted notification in real time |
| `doctor:availability_changed` | Server → Client | Broadcasts updated doctor availability to department room |
| `crowd:updated` | Server → Client | Updates Admin overview & heatmap live |
