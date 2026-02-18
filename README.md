# CorE.dev – Ultimate Monthly Habit Tracker

A production-ready, minimal habit tracking web application built with Next.js, TypeScript, and MongoDB.

## Philosophy

- Professional, fast, minimal UI
- Data-first approach
- No guilt-shaming UX
- Consistency over perfection
- Private by default

## Tech Stack

**Frontend:**
- Next.js 14 (App Router)
- TypeScript
- Tailwind CSS

**Backend:**
- Next.js API Routes / Server Actions
- MongoDB Atlas
- Mongoose ODM

**Auth:**
- JWT-based authentication
- Email + Password

## Project Structure

```
/frontend          # Next.js application
  /app
    /auth
    /dashboard
    /api
  /components
  /lib
  /utils
  
/backend           # MongoDB models and utilities
  /models
  /lib
```

## Quick Start

```bash
cd frontend
npm install
# Create .env.local with your MongoDB URI and JWT secret
npm run dev
```

Open http://localhost:3000 and sign up!

## Documentation

📚 **Complete documentation available:**

- **[Quick Start](QUICKSTART.md)** - Get running in 5 minutes
- **[Setup Guide](SETUP.md)** - Detailed setup instructions  
- **[API Reference](API.md)** - Complete API documentation
- **[Development Notes](DEVELOPMENT.md)** - Architecture and guidelines
- **[Deployment Checklist](DEPLOYMENT.md)** - Production deployment guide
- **[Project Summary](PROJECT_SUMMARY.md)** - Comprehensive overview
- **[File Structure](FILES.md)** - Complete file listing

## Setup Instructions

### Prerequisites

- Node.js 18+ installed
- MongoDB Atlas account (free tier works)

### Installation

1. Install dependencies:
   ```bash
   cd frontend
   npm install
   ```

2. Create `.env.local` in the frontend directory:
   ```env
   MONGODB_URI=mongodb+srv://user:pass@cluster.mongodb.net/habittracker
   JWT_SECRET=run_node_-e_"console.log(require('crypto').randomBytes(32).toString('hex'))"
   NEXT_PUBLIC_APP_URL=http://localhost:3000
   ```

3. Run the development server:
   ```bash
   npm run dev
   ```

4. Open [http://localhost:3000](http://localhost:3000)

For detailed setup, see [SETUP.md](SETUP.md)

## Features

- ✅ User authentication (signup/login)
- ✅ Create and manage habits
- ✅ Daily habit logging with monthly grid view
- ✅ Analytics (streaks, completion percentages)
- ✅ Monthly calendar with week grouping
- ✅ Timezone-aware logging

## Deployment

Designed for Vercel deployment:

1. Push to GitHub
2. Import to Vercel
3. Add environment variables
4. Deploy

## Security

- JWT-based authentication
- Passwords hashed with bcrypt
- User data isolation
- Protected API routes
- No hardcoded secrets

## License

Private project
