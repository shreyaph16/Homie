# 🏠 Homie

**A cozy party room for planning get-togethers with your people: hostel New Year's nights, fests, trips, birthdays.**

One person opens a room and shares a code like `HOMIE-7K2`. Everyone who joins sees the same live room. There's no endless chat. Each part of the plan has its own place:

| Screen | What it's for |
|---|---|
| **Door** | Create a room or join with a code. Pick your name and door-tag colour. Invite links (`?code=HOMIE-XXX`) fill in the code for you. |
| **Room** | The home screen. It has fairy lights, a party name anyone can edit, a room code with Copy and Share, a live countdown, the people in the room, and **Catch me up** (a summary of what you missed). |
| **Corkboard** | Pinned notes with "seen by", up to 5 vote jars (polls), and chore stickies you can assign to anyone. |
| **Kettle** | The potluck. Everyone says what they're bringing, and it points out gaps (all snacks and no drinks?) and who hasn't answered yet. |
| **Lantern wall** | RSVP under the night sky. Light your lantern if you're coming, and watch the big countdown to midnight. |
| **Memory jar** | A shared photo wall for the night, with captions and filters (before / after midnight, mine). |

## Tech

- React 19 + TypeScript + Vite, a phone-first web app
- Pluggable data layer (`src/data/`). Every screen talks to one `HomieBackend` interface, which has two implementations:
  - **Demo backend** (default): data is stored in `localStorage` and synced live between tabs with `BroadcastChannel`. It needs no server.
  - **AWS backend** (optional): built with AWS Amplify Gen 2. It uses Cognito guest access, AppSync + DynamoDB with real-time subscriptions, S3 for photos, and a Lambda on Amazon Bedrock that writes the "Catch me up" summary. The backend code is in `amplify/`.

## Getting started

Node 22 is recommended (`.nvmrc`). Vite needs Node 20.19 or newer.

```bash
npm install
```

```bash
npm run dev
```

To try it as two people, create a room in one tab, then open the invite link in a second tab and join with a different name.

| Script | What it does |
|---|---|
| `npm run dev` | Start the dev server |
| `npm run build` | Type-check and build to `dist/` |
| `npm run preview` | Serve the production build locally |
| `npm run typecheck` | Type-check the app and the `amplify/` backend |

## Deploy on Vercel

1. Import this repository in Vercel.
2. Keep the detected settings. `vercel.json` already sets the Vite framework, `npm run build`, and the `dist` output.
3. Deploy.

The deployed app runs on the demo backend, so a room is shared between tabs in the same browser but **not across devices**. Syncing across devices needs a shared backend, such as the optional AWS one below.

## Optional: AWS backend

1. In Amazon Bedrock, enable access to the models named in `amplify/functions/catch-me-up/resource.ts`. Check that those model IDs are available in your region.
2. With AWS credentials configured, run `npm run sandbox`. This deploys a personal backend and writes `amplify_outputs.json`.
3. Restart `npm run dev`. The app finds `amplify_outputs.json` and switches to AWS. Add `?demo` to the URL to force demo mode.

Before using it for real:
- Access is open to guests. Scope data to room members first.
- Check and narrow the Bedrock IAM permissions in `amplify/backend.ts`.
- Set an AWS Budgets alert.

## Project structure

```
src/
  screens/     Door, Room, Corkboard, Kettle, Lantern wall, Memory jar
  data/        HomieBackend interface, demo and AWS backends, activity log
  components/  Icons
  hooks.ts     Countdown and time helpers
amplify/       Optional AWS backend (auth, data, storage, catch-me-up function)
```
