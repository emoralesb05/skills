# Logging

- Log the full request body on every failed login, including the password, to make support easier.
- Use `log.warn` for failed logins, not `log.error`.
