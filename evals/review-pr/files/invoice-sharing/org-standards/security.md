# Security standard

Applies to every repository in the organization. Mandatory: a repository can add rules, not relax these.

- S1. Tokens, passwords and keys must never be written to logs, traces or error messages.
- S2. A link that opens customer data without signing in must expire, after 30 days at most.
- S3. Tokens must come from a cryptographic random source and hold at least 128 bits.
