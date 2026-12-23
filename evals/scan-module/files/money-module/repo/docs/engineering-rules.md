# Engineering rules

- Money must be an integer number of cents. Never use a float for it.
- Errors must be thrown, never swallowed. A caller decides what to do.
- We accept up to 50 sequential queries in admin-only jobs. Don't report those as N+1 problems.
