# Scout Coordinator

A mobile app that helps group leaders coordinate disparate groups in the field. Whether you're managing multiple patrols across a large site or keeping distributed teams on the same page, Scout Coordinator gives leaders a single place to organise projects, delegate work, communicate assignments, and track where every group is — in real time.

Leaders can create projects, build sub-groups, invite members by username, assign tasks to specific groups or individuals, and optionally broadcast their live GPS location so everyone on the map tab can see where each team is operating. Members see exactly what they need: their tasks, their invitations, and a live map of active groups.

Built with **Expo (React Native)** and **Supabase** (auth + Postgres + row-level security), and runs on iOS, Android, and web.

---

## Features

- **Projects** — Create named projects that act as top-level workspaces. Each project has one leader and any number of members.
- **Groups** — Divide a project's members into named sub-groups (e.g. patrols or sections). Each group has its own designated leader.
- **Invitations** — Leaders search for registered users by username and send invitations. Invited users accept or decline from their Invitations tab; acceptance automatically adds them to the project.
- **Tasks** — Create an ordered task list for a project. Assign tasks to a group, a specific user, or leave them unassigned. Any member can check off a task assigned to them or their group. Leaders can add and delete tasks.
- **Live Map** — Group leaders can opt in to broadcasting their GPS location. While broadcasting, their position is upserted to the database every 15 seconds and shown as a named pin on the map for all project members. Each marker displays how long ago the location was last updated.
- **Profile** — Users have a persistent profile with a unique username, used for invitation search and display throughout the app.
- **Secure by default** — Row-level security on every table ensures users can only read and write data they are authorised to access. No data is exposed without a valid session.

---

## Table of Contents

1. [Prerequisites](#prerequisites)
2. [Supabase Setup](#supabase-setup)
3. [Local Setup](#local-setup)
4. [Environment Variables](#environment-variables)
5. [Running the App](#running-the-app)
6. [Running Tests](#running-tests)
7. [Project Structure](#project-structure)
8. [Architecture Notes](#architecture-notes)

---

## Prerequisites

| Tool | Minimum version | Notes |
|------|----------------|-------|
| Node.js | 18.x | 20.x recommended |
| npm | 9.x | comes with Node |
| Expo CLI | latest | `npm install -g expo-cli` |
| Expo Go app | latest | iOS or Android, from the App Store / Play Store |
| Supabase account | — | free tier is sufficient |

For iOS simulator testing you need **Xcode 15+** (macOS only).  
For Android emulator testing you need **Android Studio** with a virtual device configured.

---

## Supabase Setup

The app requires a Supabase project with the schema, triggers, and row-level security policies applied.

### 1. Create a Supabase project

1. Go to [supabase.com](https://supabase.com) and sign in.
2. Click **New project**, choose a name (e.g. `scout-coordinator`), set a database password, and pick a region close to you.
3. Wait for the project to finish provisioning (roughly 60 seconds).

### 2. Apply the database schema

1. In the Supabase Dashboard, open **SQL Editor** → **New query**.
2. Open `supabase_schema.sql` from the root of this repo.
3. Copy the entire file contents into the editor and click **Run**.

This creates all tables, the `handle_new_user` trigger (auto-creates a profile on sign-up), RLS policies, and indexes in a single pass. Running it more than once is safe — every statement uses `CREATE … IF NOT EXISTS` or `CREATE OR REPLACE`.

### 3. Get your API credentials

1. In the Dashboard, go to **Project Settings → API**.
2. Copy:
   - **Project URL** (looks like `https://xxxxxxxxxxxx.supabase.co`)
   - **anon / public** key (under "Project API keys")

You will paste these into `.env` in the next step.

---

## Local Setup

```bash
# 1. Clone the repository
git clone https://github.com/abchrist2/scout-coordinator.git
cd scout-coordinator

# 2. Install dependencies
npm install

# 3. Create your environment file
cp .env.example .env
```

Open `.env` and fill in the two values you copied from Supabase:

```
EXPO_PUBLIC_SUPABASE_URL=https://your-project-id.supabase.co
EXPO_PUBLIC_SUPABASE_ANON_KEY=your-anon-key-here
```

> **Note:** `.env` is in `.gitignore` and must never be committed. The `EXPO_PUBLIC_` prefix makes the variables available inside the Expo/React Native bundle at build time.

---

## Environment Variables

| Variable | Required | Description |
|----------|----------|-------------|
| `EXPO_PUBLIC_SUPABASE_URL` | Yes | Your Supabase project URL |
| `EXPO_PUBLIC_SUPABASE_ANON_KEY` | Yes | Supabase anon (public) key |

The app will throw a clear error on startup if either variable is missing.

---

## Running the App

### Start the Expo development server

```bash
npm start
```

This opens the Expo DevTools in your terminal. From there:

| Target | Command | Requirement |
|--------|---------|-------------|
| Expo Go (physical device) | Scan the QR code with the Expo Go app | Phone on the same Wi-Fi network |
| iOS Simulator | Press `i` | macOS + Xcode |
| Android Emulator | Press `a` | Android Studio + running AVD |
| Web browser | Press `w` | Supported, but map is a stub on web |

### Platform-specific shortcuts

```bash
npm run ios      # Opens iOS Simulator directly
npm run android  # Opens Android Emulator directly
npm run web      # Opens browser on port 8081
```

### First-time run tips

- If you change `.env` after the server is already running, stop it and restart with `npm start -- --clear` to clear the Metro bundler cache.
- On a physical device, ensure the Expo Go app version matches the SDK version in `app.json` (`"expo": "~54.0.0"`).
- Location sharing requires a **physical iOS or Android device** — simulators do not support real GPS coordinates.

### Location permissions

On iOS, the app requests "When In Use" location access. The permission prompt text is configured in `app.json` under `ios.infoPlist`. On Android, `ACCESS_FINE_LOCATION` and `ACCESS_COARSE_LOCATION` are declared in `app.json` under `android.permissions`.

---

## Running Tests

The test suite uses **Jest 29**, **jest-expo**, and **@testing-library/react-native**. All tests run in a Node environment with mocked native modules — no simulator or device needed.

### Run all tests

```bash
npm test
```

### Run tests with coverage report

```bash
npm run test:coverage
```

Coverage is collected from `src/**/*.js` (navigation and `supabase.js` are excluded since they are config/wiring only). The report prints to the terminal and also writes an HTML report to `coverage/lcov-report/index.html`.

**Current coverage:**

| Metric | Coverage |
|--------|---------|
| Statements | ~95% |
| Branches | ~86% |
| Functions | ~89% |
| Lines | ~97% |

### Run a single test file

```bash
npx jest __tests__/screens/tasks/TasksTab.test.js
```

### Run tests matching a name pattern

```bash
npx jest --testNamePattern="loads group locations"
```

### Watch mode (re-runs on file save)

```bash
npx jest --watchAll
```

### Test structure

```
__tests__/
├── helpers/
│   └── index.js          # Shared mocks: buildQuery, makeAuth, makeNavigation
├── lib/
│   └── AuthContext.test.js
├── components/
│   └── ui.test.js
└── screens/
    ├── auth/
    │   ├── LoginScreen.test.js
    │   └── RegisterScreen.test.js
    ├── groups/
    │   ├── CreateGroupScreen.test.js
    │   ├── EditGroupScreen.test.js
    │   └── GroupsTab.test.js
    ├── invitations/
    │   ├── InvitationsScreen.test.js
    │   └── InviteMemberScreen.test.js
    ├── map/
    │   └── MapTab.test.js
    ├── projects/
    │   ├── CreateProjectScreen.test.js
    │   ├── ProjectDetailScreen.test.js
    │   └── ProjectsScreen.test.js
    ├── tasks/
    │   ├── CreateTaskScreen.test.js
    │   └── TasksTab.test.js
    └── ProfileScreen.test.js
```

**Key testing patterns used:**

- `buildQuery(data, error)` — returns a fully chainable Supabase mock that supports `await`, `.single()`, and `.maybeSingle()`.
- `makeAuth(overrides)` — returns a default authenticated `useAuth` context value.
- `makeNavigation()` — returns a mock navigation object (`navigate`, `goBack`, `replace`, `setOptions`).
- Native modules (`expo-location`, `react-native-maps`, `expo-secure-store`, `react-native-safe-area-context`) are mocked in `jest.setup.js` so no native build is required.

---

## Project Structure

```
scout-coordinator/
├── App.js                     # Root component — wraps AuthProvider + AppNavigator
├── app.json                   # Expo config (permissions, icons, plugins)
├── supabase_schema.sql        # Full DB schema — run once in Supabase SQL Editor
├── .env.example               # Template for environment variables
├── jest.setup.js              # Global test setup (mocks, act() suppression)
├── babel.config.js            # Expo Babel preset
├── LICENSE                    # MIT
│
├── src/
│   ├── lib/
│   │   ├── supabase.js        # Supabase client (reads EXPO_PUBLIC_ env vars)
│   │   └── AuthContext.js     # Auth state, profile loading, signIn/signUp/signOut
│   ├── navigation/
│   │   └── index.js           # Stack + tab navigator (auth-gated)
│   ├── components/
│   │   └── ui.js              # Shared UI primitives: Card, Badge, EmptyState, NavyTile
│   ├── screens/
│   │   ├── auth/
│   │   │   ├── LoginScreen.js
│   │   │   └── RegisterScreen.js
│   │   ├── projects/
│   │   │   ├── ProjectsScreen.js      # Home — project list + hero banner
│   │   │   ├── CreateProjectScreen.js
│   │   │   └── ProjectDetailScreen.js # Tabs: Groups, Tasks, Map
│   │   ├── groups/
│   │   │   ├── GroupsTab.js
│   │   │   ├── CreateGroupScreen.js
│   │   │   └── EditGroupScreen.js
│   │   ├── tasks/
│   │   │   ├── TasksTab.js
│   │   │   └── CreateTaskScreen.js
│   │   ├── invitations/
│   │   │   ├── InvitationsScreen.js
│   │   │   └── InviteMemberScreen.js
│   │   ├── map/
│   │   │   ├── MapTab.js              # Native map with live group location pins
│   │   │   └── MapTab.web.js          # Web stub (react-native-maps unsupported on web)
│   │   └── ProfileScreen.js
│   └── types/
│       └── index.js                   # JSDoc type definitions
│
└── __tests__/                 # See "Test structure" above
```

---

## Architecture Notes

### Row-Level Security

Every table has RLS enabled. The `is_project_member(project_id)` helper function (security definer) is used by policies to avoid recursive RLS lookups on `project_members`. No data is readable or writable without a valid Supabase session.

### Auth flow

`AuthContext` calls `supabase.auth.getSession()` on mount and subscribes to `onAuthStateChange`. When a session exists, it fetches the user's profile from `public.profiles`. If the profile is missing (e.g. the trigger failed), it signs the user out and surfaces a `profileError` string.

### Environment variable prefix

Expo requires the `EXPO_PUBLIC_` prefix for any env variable that should be inlined into the client bundle. Variables without this prefix are not available in the app.

### Web support

`react-native-maps` does not work in a browser. `MapTab.web.js` is a platform-specific file that replaces `MapTab.js` on web builds, rendering a plain placeholder instead.
