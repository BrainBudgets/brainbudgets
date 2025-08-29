# Mental Health App

A comprehensive mental health platform with mobile app for patients and web portals for therapists and organizations.

## Architecture

This monorepo uses Turborepo to manage multiple apps and shared packages:

### Apps
- **mobile**: React Native (Expo) app for patients
- **therapist-portal**: Next.js web app for therapists
- **admin-portal**: Next.js web app for organizations

### Packages
- **@mental-health/ui**: Shared UI components
- **@mental-health/api**: tRPC API router and endpoints
- **@mental-health/database**: Prisma database client and schema
- **@mental-health/types**: Shared TypeScript types
- **@mental-health/auth**: NextAuth configuration
- **@mental-health/config**: Shared ESLint configuration

## Getting Started

### Prerequisites
- Node.js 18+
- PostgreSQL database

### Installation

```bash
npm install
```

### Environment Setup

Create a `.env` file in the root with:

```env
DATABASE_URL="postgresql://user:password@localhost:5432/mental_health"
NEXTAUTH_SECRET="your-secret-key"
NEXTAUTH_URL="http://localhost:3001"
```

### Database Setup

```bash
# Generate Prisma client
npm run db:generate -w @mental-health/database

# Push schema to database
npm run db:push -w @mental-health/database

# Run migrations
npm run db:migrate -w @mental-health/database
```

### Development

Run all apps in development mode:

```bash
npm run dev
```

Run specific apps:

```bash
# Mobile app
npm run dev -w @mental-health/mobile

# Therapist portal
npm run dev -w @mental-health/therapist-portal

# Admin portal  
npm run dev -w @mental-health/admin-portal
```

### Build

Build all apps:

```bash
npm run build
```

## Features

### Patient Mobile App
- Mood tracking
- Assessment questionnaires (PHQ-9, GAD-7)
- Appointment management
- Progress visualization
- Push notifications

### Therapist Portal
- Patient management
- Appointment scheduling
- Progress monitoring
- Assessment review
- Notes and documentation

### Admin Portal
- Organization management
- Therapist management
- Analytics dashboard
- System configuration

## Technology Stack

- **Mobile**: React Native, Expo SDK 52
- **Web**: Next.js 15, React 18
- **API**: tRPC v11
- **Database**: PostgreSQL with Prisma
- **UI**: Tailwind CSS, Radix UI
- **Authentication**: NextAuth.js
- **State Management**: React Query
- **Monorepo**: Turborepo

## Project Structure

```
mental-health-app/
├── apps/
│   ├── mobile/           # React Native app
│   ├── therapist-portal/ # Next.js therapist web app
│   └── admin-portal/     # Next.js admin web app
├── packages/
│   ├── ui/              # Shared UI components
│   ├── api/             # tRPC API
│   ├── database/        # Prisma database
│   ├── types/           # TypeScript types
│   ├── auth/            # Authentication
│   └── config/          # Shared configs
└── turbo.json           # Turborepo config
```

## Scripts

- `npm run dev` - Start all apps in development
- `npm run build` - Build all apps
- `npm run lint` - Run linting
- `npm run type-check` - Type check all packages
- `npm run clean` - Clean all build artifacts