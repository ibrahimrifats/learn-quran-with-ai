## ADDED Requirements

### Requirement: Admin-only access
`/admin-dashboard` SHALL render only for a signed-in user whose Supabase `app_metadata.role` is `"admin"` (settable only with the secret key or SQL, never by the user). All other visitors, signed in or not, SHALL receive a 404. If no user has the role, nobody is admin.

#### Scenario: Other user
- **WHEN** a signed-in user without the admin role opens `/admin-dashboard`
- **THEN** the response is 404 and no stats query runs

#### Scenario: Role claimed by the user
- **WHEN** a user writes `role: "admin"` into their own `user_metadata`
- **THEN** the response is still 404

#### Scenario: Admin
- **WHEN** the user with the admin role opens it
- **THEN** the dashboard renders with `noindex`

### Requirement: Paginated users, 50 per page
The users table SHALL show at most 50 users per page, newest first, with next/previous navigation using keyset pagination.

#### Scenario: Second page
- **WHEN** the admin follows "Next" on a full first page
- **THEN** the next 50 users are shown with no overlap

### Requirement: Audience statistics
The dashboard SHALL show total sign-ins, gender split including "not provided", country counts including "not provided", daily active users and monthly (30-day) active users, counting signed-in users only.

#### Scenario: Profile without optional answers
- **WHEN** a user skipped gender and country
- **THEN** they are counted under "not provided"
