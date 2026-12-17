# nutree 🌱
**_Mindful nutrition made easy._**

your daily life companion for finding the best recipes, advice and offers in your city and sharing them with the people closest to you.

> beta: no real store data, offers are mock data and the map only contains a section of Hannover as an example. Everything else is fully functional.

## key features
### collaborative boards

<img width="1920" height="846" alt="Generic PnP Monitor (Area) 2026-12-17 01 55 PM" src="https://github.com/user-attachments/assets/ab70605e-a966-4d9e-b3fe-99d1357a3570" />

### offers

<img width="1919" height="848" alt="Screenshot 2026-12-17 140513" src="https://github.com/user-attachments/assets/01fc603a-32dd-4add-994e-e7a5197be14a" />

### nutrition chat

<img width="1384" height="1080" alt="Generic PnP Monitor (Area) 2026-12-17 01 30 PM" src="https://github.com/user-attachments/assets/904cb5e1-25ec-4e6d-bf31-5ac841c3f6bf" />


### recipes

<img width="1836" height="1080" alt="Generic PnP Monitor (Area) 2026-12-17 01 45 PM (1)" src="https://github.com/user-attachments/assets/0160ed62-f0cf-4981-b6e9-949926c68ac7" />


## setup
### requirements
- Node.js 24.x, npm 11
- Appwrite 2.6.x (self-hosted or cloud)
- Hocuspocus (recommended) or Liveblocks -> NEXT_PUBLIC_COLLABORATION=hocuspocus|liveblocks

### installation

```bash
git clone https://github.com/23willy/nutree-web.git
cd nutree-web
npm ci
cp .env.example .env
```

fill in `.env`, then start the app:

```bash
npm run dev
```

only with Hocuspocus:

```bash
npm run collaboration
```

### appwrite
- add the app as a web app under `<console-url>/projects/<project-id>/apps`
- enable email/password and JWT under `<console-url>/projects/<project-id>/auth/settings`
- set up SMTP
- api keys:
    - APPWRITE_AUTH_KEY: sessions.write
    - APPWRITE_DATA_KEY: rows.read, rows.write, users.read, files.read
    - APPWRITE_COLLABORATION_KEY: rows.read, rows.write
- tables:

| table           | column         | type                     | size | required |
|-----------------|----------------|--------------------------|------|----------|
| boards          | ownerId        | string                   | 36   | yes      |
| boards          | title          | string                   | 100  | yes      |
| boards          | description    | string                   | 500  | no       |
| boards          | wordCount      | integer                  |      | yes      |
| boards          | characterCount | integer                  |      | yes      |
| board_members   | boardId        | string                   | 36   | yes      |
| board_members   | userId         | string                   | 36   | yes      |
| board_members   | role           | enum: owner, editor, viewer |   | yes      |
| board_members   | invitedBy      | string                   | 36   | yes      |
| board_invites   | boardId        | string                   | 36   | yes      |
| board_invites   | email          | string                   | 50   | yes      |
| board_invites   | role           | enum: editor, viewer     |      | yes      |
| board_invites   | invitedBy      | string                   | 36   | yes      |
| board_invites   | tokenHash      | string                   | 64   | no       |
| board_documents | state          | string                   | ?    | no       |

- unique indexes: board_members boardId + userId, board_invites boardId + email
- indexes: boards.ownerId, board_members.boardId/userId, board_invites.boardId/email

### tests

```bash
npm test
```

e2e: install Chromium once before the first run:

```bash
npx playwright install chromium
npm run test:e2e
```

### content pages
- local: CONTENT_SOURCE=local reads the example text in src/content
- live: CONTENT_SOURCE=bucket + APPWRITE_CONTENT_BUCKET_ID
- real text lives in content.private/ (gitignored), same layout as src/content
- check before uploading: npm run content:check
- npm run content:export writes the upload files into content.private/export, upload them to the bucket as they are
- Coolify: both vars also at build time, the build reads the bucket and fails on a bad file instead of going live

### locales
- translations live in `src/locales/<language>/<namespace>.json`
- a new language needs a `LOCALE_META` entry in `registry.ts`
- missing keys fall back to English
- legal pages are stored in a bucket or in separate local files

## architecture
### frontend
- Next.js, Tailwind CSS, shadcn/ui, GSAP, Motion, Tiptap, Yjs, Zustand, Zod, MapLibre, Protomaps, PMTiles

### backend
- Next.js, Appwrite (self-hosted or cloud), Hocuspocus or Liveblocks, React Email

### deployment
- self-hosted on a single instance
- bunny.net or Cloudflare proxy recommended
- hocuspocus is recommended over Liveblocks, runs as its own service

### security
- sessions: httpOnly secure cookie, rate limiter keys hash session secrets
- rate limiter in memory: the app runs as a single instance, adjust the in-memory store in src/features/auth/utils/rateLimit.ts for Redis if it ever runs on more than one instance

## privacy
nutree sends as little data as possible to the server
- ai chat with BYOK via providers, data never goes through our servers
- the users decide if they want to pay and how much privacy they want to have
- server sync as opt-in later

## roadmap

**planned**
- optional server sync
- weekly plans with smart calorie, budget and macro targets
- photo input
- mobile support

**not planned**
- data layer for real store offers, the app ships with mock data only

## license

All rights reserved. The code is public to read, but copying, modifying or distributing it without written consent is not permitted. Third-party rights remain unaffected.
