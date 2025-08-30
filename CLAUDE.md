# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

BrainBudgets is a comprehensive wellness tracking platform consisting of:
- **Mobile App** (React Native/Expo) for users at `apps/mobile`
- **Therapist Portal** (Next.js) for healthcare professionals at `apps/therapist-portal`
- **Admin Portal** (Next.js) for organizations at `apps/admin-portal`
- **API Server** (Express/tRPC) standalone backend at `packages/api`

## Development Commands

### Initial Setup
```bash
npm install
npm run db:generate    # Generate Prisma client
npm run db:push        # Push schema to database
```

### Development
```bash
npm run dev            # Start all apps in development mode

# Run specific apps:
npm run dev -w @brainbudgets/mobile           # Mobile app (Expo on port 8081)
npm run dev -w @brainbudgets/therapist-portal # Therapist portal (port 3001)
npm run dev -w @brainbudgets/admin-portal     # Admin portal (port 3002)
npm run dev:server -w @brainbudgets/api       # API server (port 3000)
```

### Build & Quality
```bash
npm run build          # Build all apps
npm run lint           # Run linting
npm run type-check     # Type check all packages
npm run clean          # Clean build artifacts
```

### Database
```bash
npm run db:generate    # Generate Prisma client
npm run db:push        # Push schema to database
npm run db:migrate     # Run migrations
npm run db:studio      # Open Prisma Studio
```

## Architecture & Key Decisions

### Monorepo Structure (Turborepo)
- Apps live in `apps/` directory
- Shared packages in `packages/` directory
- Use workspace commands: `npm run <command> -w @brainbudgets/<package>`

### API Architecture
The API server (`packages/api`) runs independently on port 3000 as an Express server with tRPC. It is NOT embedded in the Next.js apps. This separation allows:
- Mobile app to connect directly to the API
- Multiple web portals to share the same backend
- Independent scaling and deployment

### Port Allocation
- **3000**: API Server (Express/tRPC)
- **3001**: Therapist Portal (Next.js)
- **3002**: Admin Portal (Next.js) 
- **8081**: Mobile App (Expo Dev Server)
- **5432**: PostgreSQL Database (external Ubuntu server at 192.168.68.81)

### Database Schema
PostgreSQL with Prisma ORM. Key models:
- `User`: Central user model with role-based access (PATIENT, THERAPIST, ADMIN)
- `Event`: Activity/event logging with AI analysis
- `WellnessAssessment`, `PAQ9Assessment`, `GAD7Assessment`: Mental health assessments
- `MicroAssessmentResponse`: Strategic micro-assessment system
- `ClinicalAssessmentSchedule`: Clinical assessment scheduling

### Authentication
- Web portals use NextAuth.js
- Mobile app uses JWT tokens
- Shared auth logic in `packages/auth`

### State Management
- React Query (TanStack Query) for server state
- tRPC for type-safe API calls
- Local state with React hooks

## Important Files & Locations

### Configuration
- `.env`: Environment variables (DATABASE_URL, NEXTAUTH_SECRET, etc.)
- `turbo.json`: Turborepo pipeline configuration
- `packages/database/prisma/schema.prisma`: Database schema

### API Endpoints
- `packages/api/src/server.ts`: Express server setup
- `packages/api/src/routers/`: tRPC routers for different domains
- `packages/api/src/index.ts`: Main tRPC router export

### Mobile App
- `apps/mobile/src/screens/`: Screen components
- `apps/mobile/src/navigation/`: Navigation setup
- `apps/mobile/src/utils/api.ts`: tRPC client configuration

### Web Portals
- `apps/therapist-portal/src/pages/`: Next.js pages
- `apps/admin-portal/src/pages/`: Next.js pages
- Both use `packages/ui` for shared components

## Development Guidelines

### When Making Changes
1. Check existing patterns in neighboring files
2. Use the established libraries (no new dependencies without checking package.json)
3. Follow TypeScript strict mode
4. Maintain consistency with existing code style

### Testing Changes
Always run these commands after making changes:
```bash
npm run type-check     # Ensure no TypeScript errors
npm run lint          # Check code style
npm run build         # Verify build succeeds
```

### Common Tasks

**Adding a new API endpoint:**
1. Add router in `packages/api/src/routers/`
2. Export from main router in `packages/api/src/index.ts`
3. Use in apps via tRPC client

**Modifying database schema:**
1. Edit `packages/database/prisma/schema.prisma`
2. Run `npm run db:generate` to update client
3. Run `npm run db:push` to update database

**Adding a new screen in mobile app:**
1. Create screen in `apps/mobile/src/screens/`
2. Add to navigation in `apps/mobile/src/navigation/`
3. Use existing patterns for API calls and styling

## Current Features

### Mobile App
- Event/activity logging with AI analysis
- Wellness assessments (PHQ-9, GAD-7)
- Mood tracking and wellness visualization
- Push notifications for reminders
- Strategic micro-assessments

### Therapist Portal
- Patient management and monitoring
- Assessment review and scheduling
- Progress tracking and analytics
- Clinical notes and documentation

### Admin Portal
- Organization and therapist management
- System-wide analytics dashboard
- Configuration and settings management