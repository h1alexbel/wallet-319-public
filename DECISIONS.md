# Decisions

## Money type

Chosen: PostgreSQL `NUMERIC(18, 2)`, Prisma `Decimal`, and GraphQL decimal strings.

Balances are calculated exactly in PostgreSQL and returned without a conversion through JavaScript `number`. The fixtures include `0.10` and `0.20`: with binary floating-point arithmetic their sum can appear as `0.30000000000000004`. In the README, a transaction amount appears as `"0.10"`; a GraphQL `Float` would serialize it as `0.1`, losing the fixed two-decimal representation. Mutation inputs reject more than two fractional digits rather than rounding them.

## Primary keys and seed data

Chosen: Keep `SERIAL` IDs and advance the sequences in a new migration.

The seed sets IDs explicitly, which does not advance the sequences. Without a fix, the first new transaction would try to use ID `1`, already taken by the seed. The wallet migration calls `setval` for `users`, `accounts`, and `transactions` with each table's maximum ID. On a fresh database, their next IDs are `11`, `1002`, and `71`, respectively. Mutations take account IDs because one user can have multiple accounts in the same currency.

## Balance and available

Chosen: Use the `account_totals` view in PostgreSQL both for reads and for debit validation.

`balance` is completed incoming amounts minus completed outgoing amounts. `available` subtracts unresolved outgoing holds. A `COMPLETED` or `FAILED` child, linked by `parent_id`, closes its hold. For Alice's account `101`, transaction `24` posts `64.50` and closes hold `23` of `80.00`; the remaining `15.50` is released. Hold `22` is still open, so the fixture balance is `5723.68` and the available amount is `5423.68`. Failed operations do not post money, and incoming holds are not spendable. History shows all statuses with signs relative to the account.

## Monthly stats

Chosen: Group completed movements across the user's account boundary by UTC month and currency.

Incoming movements contribute to income and outgoing movements to expense; `count` counts those movements. Transfers between the user's own accounts are excluded. Completed refunds, chargebacks, and reversals count in the direction and month in which they actually posted. For example, transaction `11` is dated January 31 at `23:30−05:00`, so it appears in February UTC. USD, EUR, and GBP totals stay separate because the template supplies no exchange rates. The original query still works; selecting `monthlyStats.currency` identifies each row.

## Mutations and concurrency

Chosen: One PostgreSQL transaction per mutation, with row locks and a database-backed idempotency key.

Both replicas lock the affected account rows in ascending ID order. At `READ COMMITTED`, the debit checks `available` in a separate statement after acquiring the locks, so a waiting debit sees the first debit's committed balance. A transfer writes one ledger row with both account references and requires matching currencies. Repeating an idempotency key with the same operation returns the original transaction ID; changing its parameters returns a conflict. A rejected operation rolls back the key and any writes. The cross-replica integration test sends debits that together exceed the balance and checks that exactly one succeeds.

## Nested data in GraphQL

Chosen: Resolve accounts, monthly stats, and paginated history only when their fields are selected.

The README query without `transactions` issues three database queries for an existing user: a unique, case-sensitive lookup by name, a query for all their accounts joined to `account_totals`, and a monthly aggregation. Selecting `transactions` adds one query per selected account, with at most 100 rows per page ordered by timestamp and ID. That keeps wallet summaries from reading history into the application. Separate field queries can see different commits during concurrent writes; the GraphQL response is not a single database snapshot.

## Database initialization

Chosen: Apply migrations in a separate one-shot Compose service.

The `migrate` service waits for PostgreSQL to become healthy and runs `prisma migrate deploy`. Both replicas wait for successful completion and can then start together without running migrations themselves. Compose may invoke the service again on a later startup; Prisma's migration history prevents reapplying completed migrations. A deployment outside Compose would use a single release migration job and start application replicas only after it succeeds. Normal `up` and `down` preserve the database volume.

## Dockerfile

Chosen: Multi-stage build with separate `runtime` and `migrate` targets.

The application image contains the pinned Node.js 24 slim base, CA certificates and OpenSSL, compiled application and generated Prisma client, and production npm dependencies. TypeScript, Nest CLI, Prisma CLI and SQL migrations stay out of the application image. The app runs as the non-root `node` user and starts `node dist/main.js` directly, without an install, compilation, or a migration at startup.

In the ARM64 test VM, `docker image inspect` reported `189 MB` for the application image and `199 MB` for the migration image. On a warm run, each Nest process logged successful startup within the same second as its startup message.
That **measurement excludes** image pulls, database initialization, migrations, and the Compose health-check wait.

## Template conventions

Chosen: Keep the NestJS, Apollo, Prisma, PostgreSQL, and nginx stack; leave out the template's `.claude/skills` and agent guides.

One NestJS service with two replicas serves this API without requiring CQRS or separate network services. PostgreSQL row locks replace process-local locks and sticky-session assumptions; balances come from the shared database without a replica-local cache. Prisma is generated during the build, and migration tooling lives in a separate image. PostgreSQL is not published; nginx publishes only to `127.0.0.1`.

**The API has no authentication and is intended for a trusted local environment**.

## What I delegated

Chosen: The repository owner set the scope and delegated implementation to an AI coding assistant.

I used coding agent to audit the template for security issues and problems (like `docker down` in `make up`), setup isolated VM for builds and tests. In the isolated Linux VM, the agent ran the build, lint, and integration suite against two healthy replicas.
