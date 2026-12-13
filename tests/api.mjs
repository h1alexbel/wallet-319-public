import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { test } from 'node:test';

const first = process.env.API_URL ?? 'http://localhost:3000/graphql';
const second = process.env.SECOND_API_URL ?? first;

async function graphql(query, variables, endpoint = first) {
  const response = await fetch(endpoint, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ query, variables }),
  });
  return response.json();
}

const userQuery = `query ($name: String!) {
  user(name: $name) {
    name
    accounts { id currency balance available transactions { amount createdAt } }
    monthlyStats { month currency income expense count }
  }
}`;

async function user(name) {
  const result = await graphql(userQuery, { name });
  assert.equal(result.errors, undefined, JSON.stringify(result.errors));
  return result.data.user;
}

function mutation(name, input, endpoint) {
  const inputType = { deposit: 'AccountMutationInput', withdraw: 'AccountMutationInput', transfer: 'TransferInput' }[name];
  return graphql(`mutation ($input: ${inputType}!) { ${name}(input: $input) { id } }`, { input }, endpoint);
}

test('exact names, active holds and UTC monthly totals on pristine fixtures', async () => {
  const alice = await user('Alice');
  assert.equal((await user('alice')).name, 'alice');
  assert.equal(await user('No such user'), null);
  const invalidName = await graphql(userQuery, { name: '\u0000' });
  assert.equal(invalidName.errors?.[0].extensions.code, 'BAD_USER_INPUT');
  assert.deepEqual(alice.accounts.map(({ id, currency }) => [id, currency]), [['101', 'USD'], ['102', 'USD'], ['103', 'EUR'], ['104', 'GBP']]);
  assert.deepEqual(alice.accounts.slice(0, 2).map(({ balance, available }) => [balance, available]), [['5723.68', '5423.68'], ['501.23', '301.23']]);
  assert.deepEqual(alice.monthlyStats.find(({ month, currency }) => month === '2026-02' && currency === 'USD'), {
    month: '2026-02', currency: 'USD', income: '226.77', expense: '1212.33', count: 10,
  });
  assert.equal((await user('Charlie')).accounts[1].balance, '0.00');
});

test('idempotent writes and competing debits through two replicas', async () => {
  const deposit = { accountId: '104', amount: '10.25', idempotencyKey: randomUUID() };
  const results = await Promise.all([mutation('deposit', deposit, first), mutation('deposit', deposit, second)]);
  assert.ok(results[0].data?.deposit?.id, JSON.stringify(results));
  assert.deepEqual(results[0], results[1]);
  const conflict = await mutation('deposit', { ...deposit, amount: '1.00' });
  assert.equal(conflict.errors?.[0].extensions.code, 'IDEMPOTENCY_CONFLICT');
  const input = { accountId: '104', amount: '8.00', idempotencyKey: randomUUID() };
  const competing = await Promise.all([
    mutation('withdraw', input, first),
    mutation('transfer', { fromAccountId: '104', toAccountId: '302', amount: '8.00', idempotencyKey: randomUUID() }, second),
  ]);
  assert.equal(competing.filter((result) => result.errors?.[0].extensions.code === 'INSUFFICIENT_FUNDS').length, 1);
  assert.equal(competing.filter((result) => result.data).length, 1);
  assert.equal((await user('Alice')).accounts[3].balance, '2.25');
  const charlieBefore = (await user('Charlie')).accounts[1].balance;
  const success = await mutation('transfer', { fromAccountId: '104', toAccountId: '302', amount: '2.25', idempotencyKey: randomUUID() });
  assert.ok(success.data?.transfer?.id, JSON.stringify(success));
  assert.equal((await user('Alice')).accounts[3].available, '0.00');
  assert.equal((await user('Charlie')).accounts[1].balance, charlieBefore === '8.00' ? '10.25' : '2.25');
});

test('invalid or rejected mutations do not consume an idempotency key', async () => {
  const key = randomUUID();
  for (const amount of ['0.00', '-1', '0.001', '1e2', '10000000000000000']) {
    const rejected = await mutation('deposit', { accountId: '104', amount, idempotencyKey: key });
    assert.equal(rejected.errors?.[0].extensions.code, 'BAD_USER_INPUT');
  }
  const transfer = { fromAccountId: '101', toAccountId: '302', amount: '1.00', idempotencyKey: key };
  const crossCurrency = await mutation('transfer', transfer);
  assert.equal(crossCurrency.errors?.[0].extensions.code, 'BAD_USER_INPUT');
  const missing = await mutation('transfer', { ...transfer, toAccountId: '9999' });
  assert.equal(missing.errors?.[0].extensions.code, 'NOT_FOUND');
  const accepted = await mutation('transfer', { ...transfer, toAccountId: '102' });
  assert.ok(accepted.data?.transfer?.id, JSON.stringify(accepted));
});
