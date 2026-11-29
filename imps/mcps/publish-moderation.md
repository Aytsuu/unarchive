# Publish Moderation MCP

The development-only Streamable HTTP MCP endpoint at `/api/mcp` lets moderators' tools review pending submissions, approve publication, and request revisions. It returns 404 outside development.

## Authentication

Create a key from **API keys** in the moderation header. Copy the secret when it is created: it cannot be displayed again. Configure your MCP client to send `Authorization: Bearer <key>` on every request to the web application's `/api/mcp` URL (normally `http://localhost:3000/api/mcp` in local development). Never commit or share the key; use your client's secure secret storage or environment variables.

Keys are personal to the moderator who created them. Expired or revoked keys, and keys whose owner no longer has moderator access, cannot authenticate. Authenticated requests update the key's last-used time. Revoke a compromised key from the API keys page and create a replacement.

The development endpoint allows at most 120 requests per minute across all callers and 120 per minute per authenticated moderator. Requests that exceed either limit receive 429 with a `Retry-After` header. The shared limit also applies to unauthenticated requests; it avoids relying on client-supplied IP headers.

## Tools

- `health_check` takes no arguments and returns `{ "status": "ok", "service": "unarchive-publish-moderation" }` to verify the authenticated MCP connection. It does not test submission operations or change moderation data.
- `list_pending_submissions` returns review details for up to the oldest 100 pending submissions.
- `get_pending_submission` returns one pending submission, including one outside that queue.
- `approve_submission` publishes a pending submission through the existing moderation service.
- `request_submission_revision` requests changes with a nonblank reason of at most 4,000 characters.

Decisions are attributed to the authenticated key owner and use the same transactional publication, notification, and project-list invalidation flow as human moderation. Invalid, expired, and revoked keys are rejected with 401. Authentication storage failures fail closed with 503.
