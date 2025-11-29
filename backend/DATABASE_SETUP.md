# Database Setup Guide

## Overview

This guide explains how to set up and manage the PostgreSQL database for the QR Tracking System.

## Prerequisites

- Docker and Docker Compose installed
- Node.js 18+ installed

## Quick Start

### 1. Start the Database

```bash
# From the project root directory
docker-compose up -d database
```

This will start a PostgreSQL 14 container with the following default credentials:
- Host: localhost
- Port: 5432
- Database: qrtracking
- User: user
- Password: password

### 2. Run Migrations

```bash
# From the backend directory
cd backend
npm run migrate
```

This will create all necessary database tables:
- `users` - Administrator accounts
- `locations` - QR code locations
- `scans` - Scan event tracking
- `sessions` - Session management (optional)
- `migrations` - Migration tracking

### 3. Seed Initial Data

```bash
npm run seed
```

This will create a default admin user:
- Username: admin
- Password: admin123
- Email: admin@qrtracking.local

**⚠️ IMPORTANT:** Change the default password after first login!

## Environment Variables

Copy `.env.example` to `.env` and update the values:

```bash
cp .env.example .env
```

Key database configuration variables:
- `DB_HOST` - Database host (default: localhost)
- `DB_PORT` - Database port (default: 5432)
- `DB_NAME` - Database name (default: qrtracking)
- `DB_USER` - Database user (default: user)
- `DB_PASSWORD` - Database password (default: password)

## Database Schema

### Users Table
Stores administrator accounts with hashed passwords.

### Locations Table
Stores QR code locations with:
- Unique identifiers
- Scan counts
- Creation metadata

### Scans Table
Tracks individual scan events with:
- Timestamps
- User agent information
- IP addresses
- Optional geographic data

### Sessions Table (Optional)
Manages user authentication sessions.

## Migration Files

Migrations are located in `backend/migrations/` and are executed in alphabetical order:

1. `001_create_users_table.sql`
2. `002_create_locations_table.sql`
3. `003_create_scans_table.sql`
4. `004_create_sessions_table.sql`

The migration runner tracks executed migrations to prevent duplicate execution.

## Troubleshooting

### Connection Issues

If you can't connect to the database:

1. Check if the database container is running:
   ```bash
   docker-compose ps
   ```

2. Check database logs:
   ```bash
   docker-compose logs database
   ```

3. Verify connection settings in `.env` file

### Migration Failures

If a migration fails:

1. Check the error message for details
2. Verify database connection
3. Check if tables already exist
4. Review migration SQL files for syntax errors

### Reset Database

To completely reset the database:

```bash
# Stop and remove containers
docker-compose down -v

# Start fresh
docker-compose up -d database

# Wait a few seconds for database to be ready
sleep 5

# Run migrations and seed
cd backend
npm run migrate
npm run seed
```

## Manual Database Access

To access the database directly:

```bash
# Using docker exec
docker exec -it qr-tracking-db psql -U user -d qrtracking

# Or using psql locally
psql -h localhost -p 5432 -U user -d qrtracking
```

## Production Considerations

For production deployments:

1. Use strong, unique passwords
2. Enable SSL/TLS connections
3. Configure connection pooling appropriately
4. Set up regular backups
5. Monitor database performance
6. Use environment-specific credentials
7. Consider using managed database services (AWS RDS, Google Cloud SQL, etc.)
