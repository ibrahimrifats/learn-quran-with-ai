# Account API examples (hand-written)

Requests and responses of the account RPCs (`docs/api/mobile-contract.md` §9),
for the iOS and Android decoder tests. Unlike `../fixtures/`, which
`pnpm data:mobile-contract` deletes and regenerates from `public/quran`, these
are written by hand. The web's tests run every file here through the real
migration (`apps/web/supabase/tests/`) and the web adapter
(`apps/web/src/data/adapters/account-contract.test.ts`), so they can't drift.

The `guest-invite-*` files are the answers of the three guest routes under
`/api/mobile/v1/invite/` (§11), not of an RPC.
