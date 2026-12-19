# Project memory

## Product intent & audience

- **KutilOS** — Czech-language web app for handymen/small trade businesses (kutilé) to manage the full job lifecycle and sell it as a ready-made product.
- Target user: self-employed handyman wanting to sell the finished app; end users are tradespeople managing clients and jobs.
- User goal: deliver a fully finished, production-ready, sellable package (ZIP download via Bolt project menu).

## Brand personality & voice

- Czech UI copy throughout; friendly, direct tone ("ty" form toward the owner).
- Positioned as an all-in-one "operating system" for handyman work — practical, complete, trustworthy.

## Visual design & UX direction

- 5 sections: Přehled (Dashboard), Nová zakázka, Zakázky & CRM, Materiál & Ceník, Finance & Nastavení.
- Dark and light mode support; installable PWA working offline with demo data.
- Empty-state cards handled carefully (no blank cards when no data, e.g. briefcase icon on Dashboard).
- Documents (nabídka, smlouva, protokol, faktury) designed for print/PDF export, QR code for instant invoice payment, copy-to-clipboard for email/SMS.
- Interactive recalculation when switching pricing strategies (Fér / Max zisk / Úsporný).

## Decisions, constraints & rationale

- Stack: Vite + React, JSX, Tailwind, lucide-react; `@/` path alias per `.bolt/prompt`; no extra UI/icon packages.
- Auto job package generates: kalkulace, materiál with 10 % reserve, postup, nářadí, časový odhad, nabídka, smlouva, protokol, zálohová faktura.
- Order state machine: final invoicing locked until client approval; automatic invoice numbering.
- CRM tracks history and lost partners; material catalog supports custom prices; finance section with CSV export.
- Database optional: app runs with demo data without it; buyer supplies two config keys (never store actual keys in memory). Per-user data isolation. Auth via email + password (credentials handled via secure storage only).
- Type checking and production build must pass before delivery (verified in last turn).
- Distribution: buyer downloads ZIP from Bolt project menu; runs with `npm install && npm run dev` after installing Node.js.

## Open questions & assumptions

- Assumed IČO display on all documents is desired when client has it filled in.
- Assumed buyer will configure database themselves; exact key names/locations in config file not yet documented for the buyer.
- No licensing, pricing, or distribution terms defined yet for selling the package.