---
title: Conocer
sdk: static
app_file: index.html
---
# Conocer

An inclusive, warm-editorial social discovery web app built with **React**, **Vite**, **Tailwind CSS v4**, and **Framer Motion**.

Conocer blends a **Nearby Proximity Grid** with a classic **Swipe Deck**, across three switchable modes (**Date**, **Friends**, **Network**), with full support for every gender identity, pronoun, sexual orientation, and relationship style.

## Features

- **3 Modes**: Date, Friends, and Network — each with its own accent palette, profile deck, and inbox.
- **Nearby Grid & Swipe Deck**: Toggle between a distance-sorted proximity grid (with live online dots, quick filter chips, and instant Taps) and a gesture-driven swipe deck with keyboard shortcuts (`←`, `→`, `↑`, `Space`, `Z`).
- **Inclusive Identity & Filters**: Optional gender, pronouns, sexual orientation, and relationship style selectors during sign-up and profile editing, plus matching filters (`Show Me`, `Orientation`, `Relationship Style`, Online, Distance, Age, Verified, Interests).
- **Direct Messaging & Rich Chat**: Instant messaging without swipe barriers, 24h match countdown rings with Extend (+24h), Opening Move icebreakers, emoji picker, compressed photo sharing, meetup spot cards, and read receipts.
- **Privacy & Safety**: Online toggle, Hide Exact Distance, Incognito Mode, Block / Unblock list, and Report workflow.
- **Auth & Persistence**: Matching Log In / Create Account flow with 18+ age validation and Demo access, persisted in `localStorage` with client-side image compression.
- **PWA Support**: Web app manifest, SVG icon, and offline service worker.

## Getting Started

```bash
npm install
npm run dev
```

Open [http://localhost:5173](http://localhost:5173).

## Production Build

```bash
npm run build
npm run preview
```

## Deploying Live

1. Copy `.env.example` to `.env` once you connect a real backend (e.g., **Supabase** Auth, Postgres, Realtime, and Storage).
2. Push this repository to GitHub (`.gitignore` already excludes `node_modules/`, `dist/`, and `.env`).
3. Import the repo into **Vercel** (or Netlify / Cloudflare Pages) to deploy with HTTPS.
4. Add Privacy Policy, Terms of Service, and Safety Guidelines pages before opening to the public.
