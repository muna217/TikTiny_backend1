# tiktiny backend (Express + SQLite)

## Setup
1) Install Node.js 18+
2) `npm install`
3) Copy `.env.example` to `.env` and adjust (optional)
4) `npm start`

## Creator enrollment
- Register a user normally (consumer).
- Promote them to `creator` by making a POST to `/api/admin/promote-creator` with header `X-Admin-Secret` set to `CREATOR_PROMO_SECRET` from `.env` and JSON body: `{ "email": "user@example.com" }`.
