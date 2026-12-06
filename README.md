# DNYF Facer Backend

Express API foundation for DNYF Facer.

## Principles
- Local-first facial processing.
- No account system in the initial release.
- No automatic image uploads.
- Supabase secret keys remain server-side.
- Versioned REST API.
- Explicit consent required for future image uploads.

## Setup
npm install
cp .env.example .env
npm run check
npm start

## Endpoints
GET /health
GET /health/ready
GET /api/v1

## Live Application

**DNYF Facer V4.0**

Access the deployed application:

https://elitelogistics.github.io/dfacer/

## Backend API

The Express backend runs separately from the GitHub Pages frontend.

- Local API: `http://127.0.0.1:3000`
- Health: `/health`
- API documentation: `/api/v1`
- Supabase: Connected server-side
