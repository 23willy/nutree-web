## nutree 🌱
**_Mindful nutrition made easy._**

## key features
1. store map
2. collaborative boards
3. nutrition chat
4. recipes

## architecture
1. frontend
- nextjs, tailwind, motion, tiptap, maplibre

2. backend
- nextjs, appwrite, liveblocks

3. deployment
- nextjs app and appwrite api as docker containers via coolify
- on kvm in de-fra

4. security
ufw, outbound ports closed, proxied via cloudflare, tunneled via cloudflared, cloudflare one access control, NETSCOUT arbor

5. privacy
- local first, don't even touch the sensitive data if possible
- server sync as opt-in later
- eu servers in frankfurt
- cloudflare services on top while nutrition data is never sent
- sessions: httpOnly secure cookie; rate limiter keys hash session secrets
- ai chat with byok via providers, data never goes through our servers, users can decide if they want to pay and how much privacy they want to have

## setup
1. requirements
- node ≥ 20.9, npm 11
- appwrite 2.6.x (self-hosted or cloud), liveblocks project (free)

2. installation
- npm ci
- cp .env.example .env
- npm run dev

3. appwrite
- add the app as webapp under <console-url>/projects/<project-id>/apps
- select email/password and JWT under <console-url>/projects/<project-id>/auth/settings
- tables:
    - boards: ownerId, title, description, wordCount, characterCount
    - board_members: boardId, userId, role (owner|editor|viewer), invitedBy; unique index: boardId + userId
    - board_invites: boardId, email, role (editor|viewer), invitedBy; unique index: boardId + email
- indexes: boards.ownerId, board_members.boardId/userId, board_invites.boardId/email

4. environment variables
   see ".env.example"

## license

- ... 