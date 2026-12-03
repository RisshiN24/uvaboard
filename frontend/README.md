# UVABoard frontend

Next.js (App Router) + React. Plain JavaScript and one global stylesheet, no UI libraries.

## Run

```bash
cd frontend
npm install
npm run dev      # http://localhost:3000
npm run build && npm start   # production build
```

## Layout

```
src/
  app/
    layout.js        page shell, flyer fonts
    page.js          home page, renders <Board>
    globals.css      all styles (board, flyer templates, dock, popup)
  components/
    Board.jsx        home board state: filters, saved, popup, horizontal scrolling
    BoardHeader.jsx  logo, month jumps, Board / Saved / Post nav, avatar
    SearchDock.jsx   bottom search, All / Tailored, filter drop-up (tags, org, dates, sort)
    Flyer.jsx        one pinned flyer (position, tilt, click to open)
    FlyerPaper.jsx   the 12 flyer templates
    Fastener.jsx     pushpin, thumbtack, tape or clip
    Motif.jsx        small SVG illustrations used on flyers
    EventModal.jsx   event detail popup (save, report)
  lib/
    board.js         seeded randomness, date formatting, filtering, board layout
    flyers.js        joins flyer template data onto events; generates a flyer if none
  data/
    events.js        placeholder events until the API exists (event fields only)
    flyerTemplates.js  flyer look per event id: template, title, colours, motif
```

## Data

Event data and flyer template data are kept apart. `src/data/events.js` holds only event
fields (what the database will hold). `src/data/flyerTemplates.js` holds how each flyer
looks, keyed by event id. `withFlyer()` in `src/lib/flyers.js` joins the two; an event with
no template entry gets a generated flyer (template seeded by id, colours and art from its
first tag).

The board reads `src/data/events.js` for now. `page.js` passes `events` and `interests`
into `<Board>`, so switching to the FastAPI backend means fetching there and passing the
same shape in. Saving, reporting and "Post a flyer" are front-end only for now
(they show a toast).
