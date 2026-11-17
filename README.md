# Order Management POC

A small order management REST API built while learning Spring Boot. It uses Spring Boot 4 on Java 21, stores data in PostgreSQL with Flyway migrations, and secures endpoints with JWT logins. A React demo app in [`frontend/`](frontend/) calls the API and shows each request as it happens.

## Features

- Layered API: controller → service → repository, with DTOs in requests and responses
- JPA entities with relationships (users, products, orders and order items)
- Transactions around operations that change several rows, such as placing an order
- Request validation and a global error handler that returns consistent JSON errors
- JWT login with `USER` and `ADMIN` roles
- Swagger UI with interactive API docs

## Prerequisites

- JDK 21
- PostgreSQL, with an empty database named `orderdb`
- Node.js 18 or newer (for the frontend only)

Maven is not needed: the project includes the Maven wrapper (`mvnw`).

## Configuration

The database login and the JWT signing key are kept out of the repository in `src/main/resources/application-local.yml`, which is listed in `.gitignore`.

1. Copy the example file:

   ```bash
   cp src/main/resources/application-local.yml.example src/main/resources/application-local.yml
   ```

2. Fill in your own values:

   ```yaml
   spring:
     datasource:
       username: your-db-username
       password: your-db-password

   app:
     jwt:
       # At least 32 characters; use a long random string.
       secret: replace-with-a-long-random-secret
   ```

**Never commit `application-local.yml`.** You can also set the `DB_USERNAME`, `DB_PASSWORD` and `JWT_SECRET` environment variables instead of using the file.

The database URL (`jdbc:postgresql://localhost:5432/orderdb`) is in `application.yml`. Flyway creates the tables on the first start.

## Running

### Backend

```bash
./mvnw spring-boot:run
```

On Windows, use `mvnw.cmd spring-boot:run`. The API runs on http://localhost:8081.

To run the tests:

```bash
./mvnw test
```

### Frontend

With the backend running, in a second terminal:

```bash
cd frontend
npm install
npm run dev
```

Open http://localhost:5173. The Vite dev server forwards `/api` requests to the backend on port 8081. See [`frontend/README.md`](frontend/README.md) for more.

## Run with Docker

Docker Compose starts PostgreSQL 18 and the backend in containers. The image is built with the tests skipped (`-DskipTests`), because the tests could need a database.

### Prerequisites

- Docker Desktop (or Docker Engine with the Compose plugin)
- Stop the local backend first (`./mvnw spring-boot:run`): the container also uses port 8081. Your local PostgreSQL can keep running; the container database is published on port 5433.

### Configure

Copy the example file and fill in your own values. `.env` is git-ignored; never commit it.

```bash
cp .env.example .env
```

`DB_PASSWORD` and `JWT_SECRET` are required. To make a random JWT secret of 48 bytes in PowerShell:

```powershell
$b = New-Object byte[] 48; [Security.Cryptography.RandomNumberGenerator]::Create().GetBytes($b); [Convert]::ToBase64String($b)
```

The mail settings are optional. Without them the app starts, but password reset emails cannot be sent. The container uses the `dev` profile, not `local`, so `application-local.yml` is never used (it is also kept out of the image).

### Start

```bash
docker compose up --build
```

- Backend: http://localhost:8081
- Swagger UI (dev profile): http://localhost:8081/swagger-ui.html
- Health: http://localhost:8081/actuator/health

The database is empty at first. Flyway creates the tables, the seeder adds the sample products, and users register themselves.

### Make an ADMIN

Register an account, then change its role inside the db container (use the `DB_USERNAME` from `.env`) and log in again:

```bash
docker compose exec db psql -U postgres -d orderdb -c "update users set role='ADMIN' where email='admin@example.com'"
```

### Logs, stop and wipe

```bash
docker compose logs -f app   # follow the backend log
docker compose down          # stop; the data is kept in the pgdata volume
docker compose down -v       # stop AND delete the database volume
```

**Warning:** `docker compose down -v` deletes every user, product and order in the container database. It cannot be undone.

### Frontend

The frontend runs outside Docker, as before. Its proxy to `localhost:8081` works unchanged:

```bash
cd frontend
npm run dev
```

## Creating an ADMIN user

New accounts always get the `USER` role. To make an admin:

1. Register an account, either with the frontend or with the API:

   ```bash
   curl -X POST http://localhost:8081/api/auth/register \
     -H "Content-Type: application/json" \
     -d '{"name": "Admin", "email": "admin@example.com", "password": "choose-a-password"}'
   ```

2. Change its role in the database:

   ```sql
   UPDATE users SET role = 'ADMIN' WHERE email = 'admin@example.com';
   ```

3. Log in again (`POST /api/auth/login`). The role is stored in the JWT, so a token issued before the change still has the `USER` role.

## API documentation

With the backend running, open Swagger UI at http://localhost:8081/swagger-ui.html.

To call protected endpoints, log in, copy the token, click **Authorize** and paste the token. Swagger UI is turned off in the `prod` profile.
