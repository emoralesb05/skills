# General Checks

Always applied regardless of stack. Stack-specific checks come from installed skills.

## Security

- [ ] Auth checks before sensitive operations
- [ ] Input validation on all external data (never trust user input)
- [ ] No secrets or credentials in code (use env vars)
- [ ] No SQL/NoSQL injection risks (parameterized queries)
- [ ] Sensitive data encrypted at rest and in transit
- [ ] Rate limiting on public-facing endpoints
- [ ] CORS configured properly for API routes
- [ ] Service role / admin access documented and justified

## Performance

- [ ] No unnecessary data fetching (over-selecting, fetching unused fields)
- [ ] Parallel operations where possible (avoid sequential when independent)
- [ ] No blocking operations in hot paths
- [ ] No barrel imports that bloat bundles (`import { x } from './utils'` not `from '.'`)

## Code Quality

- [ ] DRY principle (no repeated logic across files)
- [ ] Clear function/variable naming
- [ ] Proper error handling (no swallowed errors, no empty catch blocks)
- [ ] Proper typing for the language (in TypeScript: no `any`, no `as` casts without justification)
- [ ] Files under ~300 lines (split if larger)
- [ ] Functions under ~50 lines (extract if larger)
- [ ] Tests for critical logic and edge cases
- [ ] Accessibility basics (semantic HTML, keyboard nav, ARIA where needed)
