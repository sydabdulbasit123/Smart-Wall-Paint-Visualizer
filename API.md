# WallStudio API

Base URL: `/api`. Auth = httpOnly JWT cookie `token`. All bodies are JSON unless noted.

## Auth
| Method | Path | Notes |
|---|---|---|
| POST | /auth/register | name, email, password (min 8). Blocked when registration is closed in Admin settings |
| POST | /auth/login | email, password |
| POST | /auth/logout | |
| GET | /auth/getme | current user (includes `role`) |

## Projects (auth)
| Method | Path | Notes |
|---|---|---|
| POST | /project/create | multipart: name, image (JPG/PNG, max 5 MB) |
| GET | /project/all | |
| GET / PATCH / DELETE | /project/:id | delete also removes room photo and every saved design |
| GET | /project/:id/designs | all design trials, newest first |
| POST | /project/:id/designs | multipart: image (JPG), name, layers (JSON string). Limited by `maxDesignsPerProject` |
| DELETE | /project/:id/designs/:designId | |

`layers` item: `{ type: "colour"|"pattern", hex, finish: "matte|satin|glossy", opacity 0-1, brightness -50..50, pattern_id, pattern_name, selection: [clicks, strokes, polygons] }`

## Favourites (auth)
GET / POST / DELETE `/user/favourites` (body `{ "colour": "#AABBCC" }`)

## Public catalog
GET `/colors` (active colours) | GET `/patterns` (active patterns) | GET `/meta/settings` (siteName, allowRegistration, disclaimer)

## Meta (auth)
POST `/meta/ping` (session heartbeat) | POST `/meta/feedback` `{ rating 1-5, comment }`

## Admin (auth + role = admin)
| Method | Path |
|---|---|
| GET | /admin/stats  (KPIs) |
| GET | /admin/users, /admin/designs |
| GET / PATCH | /admin/settings |
| GET / POST | /admin/colors |
| PATCH / DELETE | /admin/colors/:id |
| GET / POST | /admin/patterns (POST is multipart: name, category, description, scale, image) |
| PATCH / DELETE | /admin/patterns/:id |

## Data model
User, Project, Design (project, user, name, painted_image_url, layers[]), Color, Pattern, Session, Feedback, Setting.
