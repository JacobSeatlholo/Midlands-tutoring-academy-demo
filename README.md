# Midlands Tutoring Academy — Demo

A polished demo portal for **Midlands Tutoring Academy**, a maths tutoring business
led by **Mr. Ashiq** in the Midlands of KwaZulu-Natal, South Africa.

Built for the client to showcase the academy's grade-specific learning portal,
teacher uploads, and a "network effect" that helps families outside the home
province find the academy.

> **Demo footer**: Built by Business Hustle.

## What's in the demo

- **Public marketing site** — hero, about Mr. Ashiq, programs by grade band,
  live network-reach map across all nine South African provinces, parent
  testimonials, and a "get in touch" form that adds the family to the network.
- **Login portal** with two demo roles:
  - **Parent** — one account, multiple learner profiles. Each learner is tied
    to a specific grade. Switch between learners (or pick a grade) and the
    materials list updates to show only that grade's worksheets, notes, past
    papers and quizzes.
  - **Teacher (Mr. Ashiq)** — upload files straight from the teacher's device;
    they appear on the academy site immediately, filtered to the matching
    grade for parents.
- **Network effect** — every enquiry is logged and contributes to the live
  "provinces we reach" panel. The more enquiries come in, the easier the next
  parent searching for "maths tutor KZN" finds Midlands Tutoring Academy.
- **Brand** — uses the client's own red-and-blue academic logo plus a
  complementary typographic system and signature accent gold.

## Demo accounts

| Role    | Email                | Password    |
| ------- | -------------------- | ----------- |
| Parent  | `parent@midlands.co.za` | `parent123` |
| Teacher | `ashiq@midlands.co.za`   | `ashiq123`  |
| Admin   | `admin@midlands.co.za`  | `admin123`  |

Any new email + a 4+ character password will auto-create a parent demo account.

## Tech stack

- **Next.js 16** (App Router) + **TypeScript**
- **Tailwind CSS 4** + **shadcn/ui** + **lucide-react** icons
- **Framer Motion** for subtle animations
- **Zustand** (with persist middleware) for client-side session/profile state
- 100% **client-side data layer** — reads seed data from
  `/public/seed-data.json` and stores teacher uploads + network enquiries in
  `localStorage`. This means the demo deploys cleanly to Vercel with **no
  database** and no environment variables.

## Local development

```bash
bun install
bun run dev
# open http://localhost:3000
```

Lint:

```bash
bun run lint
```

Regenerate the static seed bundle (after editing seed logic in
`scripts/build-seed-json.js`):

```bash
node scripts/build-seed-json.js
```

## Deploy on Vercel

1. Push this repository to GitHub.
2. Visit https://vercel.com/new and import the repo.
3. Vercel auto-detects Next.js — keep the defaults.
4. No environment variables are required.
5. Deploy.

## Project structure

```
public/
  mta-logo.jpg           # client's logo (uploaded brand asset)
  seed-data.json         # static academy resources, demo users, network leads
src/
  app/
    page.tsx             # single-page app: routes by client state
    layout.tsx           # global metadata, fonts, toasters
    api/route.ts         # health check
  components/
    mta/                 # academy-specific UI (Navbar, Footer, Landing,
                         # LoginModal, ParentPortal, TeacherPortal, ResourceCard,
                         # NetworkMap, Logo)
    ui/                  # shadcn/ui component primitives
  lib/
    store.ts             # Zustand store (user, learners, view)
    data.ts              # client-side data manager (seed JSON + localStorage)
    utils.ts             # cn() helper
```

## Built by

**Business Hustle** — bespoke demos for South African SMEs.
