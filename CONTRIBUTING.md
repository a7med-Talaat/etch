# Contributing to etch

Thanks for helping make **etch** better!

## Development Setup

```bash
git clone https://github.com/<your-username>/etch.git
cd etch
npm install
npm run dev
```

## Before Opening a Pull Request

1. Make sure TypeScript and the production build pass cleanly:
   ```bash
   npx tsc --noEmit
   npm run build
   ```
2. Keep changes focused and avoid adding unnecessary dependencies.
3. Follow Conventional Commits 1.0 for commit messages (e.g. `feat(diff): detect Cargo.toml bumps`, `fix(lint): allow slash scopes`) — you can even use **etch** itself to draft them!
4. Never commit `.env.local` files or API keys.

## Ideas Welcome

- More diff parser heuristics (Go, Rust, Python, Docker Compose)
- Additional CLI/shell escape formats
- Accessibility and keyboard-navigation refinements
- Bug reports with reproducible diff snippets
