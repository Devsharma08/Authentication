# Authentication Demo App

This repository contains a full-stack authentication demo built for the assignment.

## What is included

- Express backend with JWT authentication and role-based access control
- MongoDB database connection using Mongoose
- CRUD task management API for authenticated users
- React frontend with signup/login, protected dashboard, and task CRUD
- Swagger API documentation available at `/api-docs`

## Setup

1. Install frontend dependencies:
   ```bash
   cd Auth-ui
   pnpm install
   ```
2. Install backend dependencies:
   ```bash
   cd Auth-ui/server
   pnpm install
   ```
3. Create `.env` inside `Auth-ui/server`:
   ```text
   MONGO_URI=mongodb://127.0.0.1:27017/auth-app
   JWT_SECRET=replace-with-a-strong-secret
   ADMIN_SECRET=replace-with-admin-code
   CLIENT_URL=http://localhost:5173
   ```
4. Start the backend server:
   ```bash
   cd Auth-ui/server
   pnpm start
   ```
5. Start the frontend app:
   ```bash
   cd Auth-ui
   pnpm dev
   ```

## Features

- User registration and login with password hashing
- JWT-based authentication middleware
- Role-based access for admin vs user
- CRUD endpoints for task entities
- Client-side task management UI
- API documentation via Swagger

## Notes

- The signup form supports both `USER` and `ADMIN` roles.
- Admin signup requires `ADMIN_SECRET` from server environment.
- API docs are served at `http://localhost:5000/api-docs`.
