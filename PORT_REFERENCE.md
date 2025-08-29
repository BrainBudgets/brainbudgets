# Port Reference Guide

This document tracks all ports used in the mental health app to prevent conflicts.

## Reserved Ports

### Development Servers
- **3000** - Admin Portal (Next.js) - `apps/admin-portal`
- **3001** - Therapist Portal (Next.js) - `apps/therapist-portal` 
- **3002** - API Server (Express/tRPC) - `packages/api`
- **3003** - RESERVED for future service

### Mobile Development
- **8081** - Expo Dev Server (Primary) - `apps/mobile`
- **8082** - Expo Dev Server (Alt 1) - `apps/mobile` 
- **8083** - Expo Dev Server (Alt 2) - `apps/mobile`
- **8084** - Expo Dev Server (Alt 3) - `apps/mobile`
- **8085** - Expo Dev Server (Alt 4) - `apps/mobile`
- **8086** - Expo Dev Server (Alt 5) - `apps/mobile`

### Database & External Services
- **5432** - PostgreSQL Database (Ubuntu Server: 192.168.68.81)
- **5433** - RESERVED for PostgreSQL replica/test DB

### Other Services
- **9000-9999** - RESERVED for monitoring, logs, etc.

## Current Status
- ✅ Therapist Portal: Running on 3001
- ✅ API Server: Running stable on 3002
- ✅ Expo Dev Server: Running on 8081

## Quick Port Check Commands

### Windows
```cmd
netstat -an | findstr :3001
netstat -an | findstr :3002
netstat -an | findstr :8081
```

### Kill Port (Windows)
```cmd
npx kill-port 3002
```

## Service Startup Order
1. Database (Ubuntu Server) - Port 5432
2. API Server - Port 3002
3. Therapist Portal - Port 3001  
4. Mobile App (Expo) - Port 8081+

## Notes
- Keep ports in same service groups (30xx for web, 80xx for mobile)
- Always check this file before adding new services
- Update this file when adding new ports