# Rebun

**A bilingual (Amharic–English) learning platform designed to make curriculum-based learning more accessible to students in underserved communities.**

[Open the live platform](https://rural-learning-platform-two.vercel.app/) · [View the source code](https://github.com/zelalem-samuel-2026/rural-learning-platform)

## Overview

Rebun is an education platform built around a practical challenge: students should be able to access clear, structured learning resources regardless of their location, language, or internet conditions.

The platform brings together curriculum-organized lessons, practice activities, student progress tools, and content-management features. It is designed with mobile use and low-resource learning environments in mind.

## Current features

### For learners
- Browse learning content by grade, subject, and chapter.
- Read lesson material in English and Amharic.
- Work through lesson sections, learning objectives, key points, and recaps.
- Complete quizzes and review feedback.
- Save lesson bookmarks and track learning progress.
- Access practice and mock-exam activities.

### For educators and administrators
- Manage curriculum content, including subjects, chapters, lessons, and quiz questions.
- Create and manage practice exams.
- Use a structured JSON import helper in the lesson editor.
- Access privileged management pages through role checks and a multi-factor authentication (MFA) assurance flow.

## Design considerations

- **Bilingual learning:** the application includes English and Amharic interface and lesson-content support.
- **Mobile-oriented experience:** the interface is designed for students using phones and modest devices.
- **Low-connectivity contexts:** the project considers slow or unreliable internet access.
- **Offline limitations:** an offline-status interface and a service-worker caching script are present. However, lesson and assessment data are retrieved from Supabase, and complete offline access to that content is not currently claimed.

## Technology

- **Frontend:** React 18, TypeScript, Vite
- **Styling and UI:** Tailwind CSS, Lucide React
- **Backend services:** Supabase
- **Data:** PostgreSQL through Supabase
- **Authentication:** Supabase Auth, with role checks and MFA assurance for privileged areas

## Project structure

```text
src/
  components/       Shared layout and UI components
  features/         Feature-specific modules, including mock exams
  lib/              Supabase access, data helpers, routing, state, and translations
  pages/            Learner, administrator, and informational pages
supabase/
  migrations/       Database schema and policy migrations
public/             Static assets, app manifest, and service-worker script
```

## Run locally

### Requirements

- Node.js
- npm
- A Supabase project with the required database schema

### Setup

1. Clone the repository:

   ```bash
   git clone https://github.com/zelalem-samuel-2026/rural-learning-platform.git
   cd rural-learning-platform
   ```

2. Install dependencies:

   ```bash
   npm install
   ```

3. Create a local environment file:

   ```bash
   cp .env.example .env
   ```

4. Add your Supabase project URL and public anon key to `.env`.

5. Start the development server:

   ```bash
   npm run dev
   ```

Vite will print the local development URL in the terminal.

## Environment variables

| Variable | Purpose |
| --- | --- |
| `VITE_SUPABASE_URL` | URL of the Supabase project |
| `VITE_SUPABASE_ANON_KEY` | Public anon key used by the browser client |

Only the public anon key belongs in this frontend configuration. **Never place a Supabase service-role key or another privileged secret in a `VITE_*` variable or commit it to the repository.**

## Available scripts

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start the local development server |
| `npm run build` | Build the production frontend |
| `npm run preview` | Preview a production build locally |
| `npm run lint` | Run ESLint |
| `npm run typecheck` | Run the TypeScript check |

These scripts are provided by the project; their passing status should be confirmed in the environment used for a release.

## Database and security notes

Database migrations are maintained in `supabase/migrations/`. Review the migration history before applying it to a new Supabase project. Some earlier migrations contain broad anonymous-access policies from an earlier single-tenant setup; production deployments need a carefully reviewed, least-privilege Row Level Security (RLS) configuration.

The application also uses a browser-stored device identifier for some learner progress and saved-item operations. This identifier is not an authentication mechanism and should not be treated as a security boundary.

## Project status

Rebun is under active development. Features, curriculum coverage, and deployment configuration may evolve as the platform is tested with learners and partner schools.

## Project lead

**Zelalem Samuel**  
Contact: [info@rebun.et](mailto:info@rebun.et)

---

This repository contains the application source code and database migration history for the Rebun learning platform.
