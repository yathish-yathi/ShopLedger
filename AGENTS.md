# Repository Guidelines

## Project Structure

- `server.js` starts Express, serves the static browser UI, mounts the routers under `/api`, and handles the printable invoice at `/orders/:id/invoice`.
- `routes/` contains the products, orders, customers, and reports routers. Put HTTP request handling there and keep reusable business logic in `lib/`, alongside pricing, tax, inventory, invoice rendering, and Khata ledger logic.
- `public/` contains `index.html`, `js/app.js`, and `css/style.css`. `config.js` holds server and shop settings. `lib/store.js` reads and writes `data/db.json`, which also supplies the sample data.

## Local Development

- Run `npm install` to install the Express and body-parser dependencies.
- Run `npm start` and open `http://localhost:3000`. Set the `PORT` environment variable to change the port.
- Run `node --check lib/pricing.js` for a syntax check, substituting each changed JavaScript file. The app runs directly from source and has no build or lint script.

## Coding Style

Use two-space indentation, single-quoted JavaScript strings, and semicolons. Follow the surrounding CommonJS style in server modules with `require` and `exports` or `module.exports`. Use camelCase for functions such as `computeTotals` and lowercase names for modules such as `pricing.js`. Keep browser code compatible with the existing plain HTML, CSS, and JavaScript setup.

## Testing

`npm test` is a placeholder that exits with status 1. The repository has no test framework, test naming convention, or coverage threshold. Smoke-test changes through the affected browser view or API. For checkout changes, compare the cart preview, saved order total, and printable invoice. Back up `data/db.json` before exercising write paths and keep generated orders, settlements, and stock changes out of the commit.

## Commits and Pull Requests

Git history uses short, lowercase subjects that describe the change, such as `express routes for products and orders`. In the PR, describe the behavior change and how you verified it. Link the relevant issue when available and include screenshots for visible UI or invoice changes.
