# Tech Finder (starter)

A simple React + Vite frontend modeled after the Movie Explorer project.

## Run it

```bash
npm install
npm run dev
```

Open the local URL printed by Vite (typically http://localhost:5173/).

## What works

- Product cards in a grid
- Search by product name (click Search)
- Left sidebar with category and minimum discount filters
- Details popup
- Save / unsave toggle and a Saved Deals view

## What isn't built yet

**All products and prices are fictional examples.** No retailer API is connected.
Saved deals are currently kept only in React state: they reset after a page refresh. This is NOT the course's database-backed CRUD requirement.

Later, connect an Express `/api/deals` endpoint to a retailer API, and implement watchlist create/read/update/delete through Express + PostgreSQL + Prisma.

## Files

- `src/App.jsx`: search, filtering, saved state, popup
- `src/components/DealCard.jsx`: reusable deal card
- `src/components/FilterSidebar.jsx`: left filter panel
- `src/data/deals.js`: temporary sample data
- `src/index.css`: page layout and styling
