BEGIN;

ALTER TABLE "transactions"
  ALTER COLUMN "amount" TYPE NUMERIC(18, 2) USING "amount"::numeric(18, 2),
  ADD CONSTRAINT "transactions_positive_amount" CHECK ("amount" > 0 AND "amount" <> 'NaN'::numeric);

CREATE UNIQUE INDEX "users_name_key" ON "users" ("name");
CREATE INDEX "accounts_user_id_idx" ON "accounts" ("user_id");
CREATE INDEX "transactions_account_from_idx" ON "transactions" ("account_from");
CREATE INDEX "transactions_account_to_idx" ON "transactions" ("account_to");
CREATE INDEX "transactions_parent_id_idx" ON "transactions" ("parent_id");

CREATE VIEW "account_totals" AS
SELECT a.id,
  incoming.posted - outgoing.posted AS balance,
  incoming.posted - outgoing.posted - outgoing.held AS available
FROM accounts a
CROSS JOIN LATERAL (
  SELECT COALESCE(SUM(t.amount), 0.00) AS posted
  FROM transactions t WHERE t.account_to = a.id AND t.status = 'COMPLETED'
) incoming
CROSS JOIN LATERAL (
  SELECT COALESCE(SUM(t.amount) FILTER (WHERE t.status = 'COMPLETED'), 0.00) AS posted,
    COALESCE(SUM(t.amount) FILTER (WHERE t.status = 'HELD' AND NOT EXISTS (
      SELECT 1 FROM transactions child WHERE child.parent_id = t.id
        AND child.status IN ('COMPLETED', 'FAILED')
    )), 0.00) AS held
  FROM transactions t WHERE t.account_from = a.id
) outgoing;

CREATE TABLE "wallet_requests" (
  "key" VARCHAR(128) PRIMARY KEY,
  "account_from" INTEGER,
  "account_to" INTEGER,
  "amount" NUMERIC(18, 2) NOT NULL,
  "transaction_id" INTEGER UNIQUE REFERENCES "transactions" ("id") ON DELETE RESTRICT
);

SELECT setval(pg_get_serial_sequence('users', 'id'), (SELECT max("id") FROM "users"));
SELECT setval(pg_get_serial_sequence('accounts', 'id'), (SELECT max("id") FROM "accounts"));
SELECT setval(pg_get_serial_sequence('transactions', 'id'), (SELECT max("id") FROM "transactions"));

COMMIT;
