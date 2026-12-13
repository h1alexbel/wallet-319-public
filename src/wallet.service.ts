import { Injectable } from '@nestjs/common';
import { GraphQLError } from 'graphql';
import { Prisma } from './generated/prisma/client.js';
import { PrismaService } from './prisma/prisma.service.js';
import type {
  AccountTransaction,
  MonthlyStat,
  WalletAccount,
} from './wallet.types.js';

type Available = { available: Prisma.Decimal };

function badInput(message: string): never {
  throw new GraphQLError(message, { extensions: { code: 'BAD_USER_INPUT' } });
}

function accountId(value: string): number {
  const id = Number(value);
  if (!/^[1-9][0-9]{0,9}$/.test(value) || id > 2_147_483_647) {
    badInput('Account ID must be a positive integer.');
  }
  return id;
}

@Injectable()
export class WalletService {
  constructor(private readonly db: PrismaService) {}

  user(name: string) {
    if (name.includes('\u0000'))
      badInput('Name contains an invalid character.');
    return this.db.user.findUnique({ where: { name } });
  }

  accounts(userId: number) {
    return this.db.$queryRaw<WalletAccount[]>`
      SELECT a.id, a.currency, t.balance::text, t.available::text
      FROM accounts a JOIN account_totals t ON t.id = a.id
      WHERE a.user_id = ${userId} ORDER BY a.id`;
  }

  transactions(id: number, limit: number, offset: number) {
    if (limit < 1 || limit > 100 || offset < 0) {
      badInput('Limit must be 1–100 and offset must be nonnegative.');
    }
    return this.db.$queryRaw<AccountTransaction[]>`
      SELECT CASE WHEN account_from = ${id} THEN -amount ELSE amount END::text AS amount,
        created_at AS "createdAt"
      FROM transactions WHERE account_from = ${id} OR account_to = ${id}
      ORDER BY created_at DESC, id DESC LIMIT ${limit} OFFSET ${offset}`;
  }

  monthlyStats(userId: number) {
    return this.db.$queryRaw<MonthlyStat[]>`
      WITH ledger AS (
        SELECT t.amount, t.created_at, a.currency, true AS incoming
        FROM accounts a JOIN transactions t ON t.account_to = a.id
        LEFT JOIN accounts counterparty ON counterparty.id = t.account_from
        WHERE a.user_id = ${userId} AND counterparty.user_id IS DISTINCT FROM a.user_id
          AND t.status = 'COMPLETED'
        UNION ALL
        SELECT t.amount, t.created_at, a.currency, false AS incoming
        FROM accounts a JOIN transactions t ON t.account_from = a.id
        LEFT JOIN accounts counterparty ON counterparty.id = t.account_to
        WHERE a.user_id = ${userId} AND counterparty.user_id IS DISTINCT FROM a.user_id
          AND t.status = 'COMPLETED'
      )
      SELECT to_char(created_at AT TIME ZONE 'UTC', 'YYYY-MM') AS month, currency,
        COALESCE(SUM(amount) FILTER (WHERE incoming), 0.00)::text AS income,
        COALESCE(SUM(amount) FILTER (WHERE NOT incoming), 0.00)::text AS expense,
        COUNT(*)::int AS count
      FROM ledger GROUP BY 1, 2 ORDER BY 1, 2`;
  }

  write(from: string | null, to: string | null, value: string, key: string) {
    const accountFromId = from === null ? null : accountId(from);
    const accountToId = to === null ? null : accountId(to);
    if (accountFromId === accountToId) badInput('Accounts must be different.');
    if (!/^(?:0|[1-9][0-9]{0,15})(?:\.[0-9]{1,2})?$/.test(value)) {
      badInput(
        'Amount must be a decimal string with at most two fractional digits.',
      );
    }
    const amount = new Prisma.Decimal(value);
    if (!amount.gt(0)) badInput('Amount must be positive.');
    if (!/^[a-zA-Z0-9_-]{1,128}$/.test(key))
      badInput('Invalid idempotency key.');

    return this.db.$transaction(
      async (tx) => {
        // A conflicting insert waits for the first request to commit or roll back.
        const claimed = await tx.$executeRaw`
        INSERT INTO wallet_requests (key, account_from, account_to, amount)
        VALUES (${key}, ${accountFromId}, ${accountToId}, ${amount})
        ON CONFLICT (key) DO NOTHING`;
        if (!claimed) {
          const previous = await tx.walletRequest.findUniqueOrThrow({
            where: { key },
          });
          if (
            previous.accountFromId !== accountFromId ||
            previous.accountToId !== accountToId ||
            !previous.amount.eq(amount)
          ) {
            throw new GraphQLError(
              'Key already used for a different operation.',
              {
                extensions: { code: 'IDEMPOTENCY_CONFLICT' },
              },
            );
          }
          if (previous.transactionId === null)
            throw new Error('Incomplete committed wallet request');
          return { id: previous.transactionId };
        }

        const ids = [accountFromId, accountToId].filter((id) => id !== null);
        const accounts = await tx.$queryRaw<{ id: number; currency: string }[]>`
        SELECT id, currency FROM accounts WHERE id IN (${Prisma.join(ids)})
        ORDER BY id FOR UPDATE`;
        if (accounts.length !== ids.length) {
          throw new GraphQLError('Account not found.', {
            extensions: { code: 'NOT_FOUND' },
          });
        }
        if (
          accounts.length === 2 &&
          accounts[0].currency !== accounts[1].currency
        ) {
          badInput('Transfers require accounts in the same currency.');
        }
        if (accountFromId !== null) {
          // Read in a separate statement after acquiring the locks (READ COMMITTED).
          const [totals] = await tx.$queryRaw<Available[]>`
          SELECT available FROM account_totals WHERE id = ${accountFromId}`;
          if (totals.available.lt(amount)) {
            throw new GraphQLError('Insufficient available funds.', {
              extensions: { code: 'INSUFFICIENT_FUNDS' },
            });
          }
        }
        const transaction = await tx.transaction.create({
          data: {
            accountFromId,
            accountToId,
            amount,
            status: 'COMPLETED',
            createdAt: new Date(),
          },
          select: { id: true },
        });
        await tx.walletRequest.update({
          where: { key },
          data: { transactionId: transaction.id },
        });
        return transaction;
      },
      { isolationLevel: Prisma.TransactionIsolationLevel.ReadCommitted },
    );
  }
}
