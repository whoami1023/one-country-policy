# one-country-policy

## Requirements

- Node.js >= 22
- npm >= 10

## Setup

```bash
npm install
```

## Scripts

| Command             | Description                          |
| ------------------- | ------------------------------------ |
| `npm run dev`       | Run `src/index.ts` with watch mode   |
| `npm run build`     | Compile TypeScript to `dist/`        |
| `npm start`         | Run the compiled output              |
| `npm run typecheck` | Type-check without emitting files    |
| `npm run clean`     | Remove build artifacts               |

## Project layout

```
src/        TypeScript sources
dist/       Build output (git-ignored)
```
