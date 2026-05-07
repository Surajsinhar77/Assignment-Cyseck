# CysecK Fullstack Developer Challenge

A small performance review management app built with `Node.js` and `React` in plain JavaScript.

## What this app includes

- Admin view
  - Add, update, view, and remove employees
  - Add, update, and view performance reviews
  - Assign employees to another employee's review
  - View review progress and recent feedback activity
- Employee view
  - See review assignments that require feedback
  - Submit rating + written feedback

## Tech choices

- Backend: Node.js built-in `http` module
- Frontend: React 18 served locally from `node_modules`
- Persistence: JSON file storage in [`data/store.json`](/Users/surajkumar/Documents/Learning/Assignment/data/store.json)
- Styling: plain CSS

I chose a dependency-light setup so the app is easy to run locally and the code stays readable for a take-home review.

## Implemented API endpoints

- `GET /api/dashboard`
- `GET /api/employees`
- `POST /api/employees`
- `PUT /api/employees/:id`
- `DELETE /api/employees/:id`
- `GET /api/reviews`
- `POST /api/reviews`
- `PUT /api/reviews/:id`
- `GET /api/assignments`
- `POST /api/assignments`
- `DELETE /api/assignments/:id`
- `POST /api/assignments/:id/feedback`

## Assumptions

- Authentication is out of scope, so the "employee view" uses an employee switcher to simulate who is logged in.
- A review belongs to one reviewee and can have multiple reviewer assignments.
- Deleting an employee is blocked if they are already referenced by a review or assignment.
- Review removal was not implemented because the challenge only explicitly asked to add/update/view reviews.
- Local JSON persistence is enough for the challenge and keeps the app easy to run.

## Run locally

```bash
npm install
npm start
```

Then open:

```text
http://localhost:3000
```

## Project structure

- [`server.js`](/Users/surajkumar/Documents/Learning/Assignment/server.js): API routes, static file server, validation, and persistence
- [`public/app.js`](/Users/surajkumar/Documents/Learning/Assignment/public/app.js): React SPA
- [`public/styles.css`](/Users/surajkumar/Documents/Learning/Assignment/public/styles.css): UI styling
- [`data/store.json`](/Users/surajkumar/Documents/Learning/Assignment/data/store.json): seed data
