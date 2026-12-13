# Wallet

Local GraphQL wallet with two NestJS replicas, nginx and PostgreSQL.

To run it:

```sh
docker compose up       # or: make up
docker compose ps       # look for two healthy app containers
docker compose down     # keeps the database volume
```

The endpoint is `http://127.0.0.1:3000/graphql`. This demo has no authentication; keep it on loopback. Compose creates a wallet database and applies its demo fixtures on the first launch. The example password is for local use only.

## Queries and mutations

```graphql
query Wallet($name: String!) {
  user(name: $name) {
    name
    accounts {
      id
      currency
      balance
      available
      transactions {
        amount
        createdAt
      }
    }
    monthlyStats {
      month
      currency
      income
      expense
      count
    }
  }
}
```

`transactions(limit: 100, offset: 0)` is paginated. Money fields are decimal strings. Select `currency` in `monthlyStats` to distinguish separate rows in the same month.

```graphql
mutation {
  deposit(input: {accountId: "101", amount: "20.00", idempotencyKey: "example-deposit-1"}) { id }
  withdraw(input: {accountId: "101", amount: "5.00", idempotencyKey: "example-withdraw-1"}) { id }
  transfer(input: {fromAccountId: "101", toAccountId: "201", amount: "3.25", idempotencyKey: "example-transfer-1"}) { id }
}
```

Generate a distinct idempotency key for each intended operation and repeat that key if retrying the same operation.

## Integration tests

With a fresh fixture database and the stack running, `npm test` exercises the API and writes test transactions. Set `API_URL` and `SECOND_API_URL` to the two replicas' direct endpoints to verify concurrent writes across both; by default both requests go through nginx.

## Responses from a fresh database

These are the actual responses to the query above, captured before running mutation tests.

<details>
<summary>Alice</summary>

```json
{
  "data": {
    "user": {
      "name": "Alice",
      "accounts": [
        {
          "id": "101",
          "currency": "USD",
          "balance": "5723.68",
          "available": "5423.68",
          "transactions": [
            {
              "amount": "-9.97",
              "createdAt": "2026-12-01T08:00:00.000Z"
            },
            {
              "amount": "200.00",
              "createdAt": "2026-04-01T12:00:00.000Z"
            },
            {
              "amount": "500.00",
              "createdAt": "2026-03-20T12:00:00.000Z"
            },
            {
              "amount": "2500.10",
              "createdAt": "2026-03-12T09:00:00.000Z"
            },
            {
              "amount": "1000.00",
              "createdAt": "2026-03-10T10:00:00.000Z"
            },
            {
              "amount": "-25.00",
              "createdAt": "2026-03-09T10:00:00.000Z"
            },
            {
              "amount": "-25.00",
              "createdAt": "2026-03-08T10:00:00.000Z"
            },
            {
              "amount": "-64.50",
              "createdAt": "2026-03-07T10:00:00.000Z"
            },
            {
              "amount": "-80.00",
              "createdAt": "2026-03-06T10:00:00.000Z"
            },
            {
              "amount": "-300.00",
              "createdAt": "2026-03-05T10:00:00.000Z"
            },
            {
              "amount": "100.00",
              "createdAt": "2026-02-28T22:00:00.000Z"
            },
            {
              "amount": "-1100.00",
              "createdAt": "2026-02-20T12:00:00.000Z"
            },
            {
              "amount": "75.25",
              "createdAt": "2026-02-15T10:00:00.000Z"
            },
            {
              "amount": "-150.00",
              "createdAt": "2026-02-14T10:00:00.000Z"
            },
            {
              "amount": "-33.33",
              "createdAt": "2026-02-12T10:00:00.000Z"
            },
            {
              "amount": "-33.33",
              "createdAt": "2026-02-11T10:00:00.000Z"
            },
            {
              "amount": "-33.33",
              "createdAt": "2026-02-10T10:00:00.000Z"
            },
            {
              "amount": "49.99",
              "createdAt": "2026-02-03T11:00:00.000Z"
            },
            {
              "amount": "-12.34",
              "createdAt": "2026-02-01T04:30:00.000Z"
            },
            {
              "amount": "0.30",
              "createdAt": "2026-02-01T00:00:00.000Z"
            },
            {
              "amount": "-20.00",
              "createdAt": "2026-01-31T23:59:59.999Z"
            },
            {
              "amount": "50.00",
              "createdAt": "2026-01-25T11:00:00.000Z"
            },
            {
              "amount": "-199.99",
              "createdAt": "2026-01-20T14:00:00.000Z"
            },
            {
              "amount": "2500.10",
              "createdAt": "2026-01-15T09:00:00.000Z"
            },
            {
              "amount": "-1000.00",
              "createdAt": "2026-01-10T12:00:00.000Z"
            },
            {
              "amount": "-45.67",
              "createdAt": "2026-01-06T03:00:00.000Z"
            },
            {
              "amount": "-45.67",
              "createdAt": "2026-01-05T18:00:00.000Z"
            },
            {
              "amount": "0.20",
              "createdAt": "2026-01-02T10:05:00.000Z"
            },
            {
              "amount": "0.10",
              "createdAt": "2026-01-02T10:00:00.000Z"
            },
            {
              "amount": "2500.10",
              "createdAt": "2025-12-15T09:00:00.000Z"
            }
          ]
        },
        {
          "id": "102",
          "currency": "USD",
          "balance": "501.23",
          "available": "301.23",
          "transactions": [
            {
              "amount": "-200.00",
              "createdAt": "2026-04-01T12:00:00.000Z"
            },
            {
              "amount": "-500.00",
              "createdAt": "2026-03-20T12:00:00.000Z"
            },
            {
              "amount": "1.23",
              "createdAt": "2026-02-01T00:00:01.000Z"
            },
            {
              "amount": "1000.00",
              "createdAt": "2026-01-10T12:00:00.000Z"
            }
          ]
        },
        {
          "id": "103",
          "currency": "EUR",
          "balance": "972.62",
          "available": "972.62",
          "transactions": [
            {
              "amount": "-500.00",
              "createdAt": "2026-04-02T10:00:00.000Z"
            },
            {
              "amount": "-0.10",
              "createdAt": "2026-03-26T10:00:00.000Z"
            },
            {
              "amount": "0.70",
              "createdAt": "2026-03-25T10:00:00.000Z"
            },
            {
              "amount": "19.99",
              "createdAt": "2026-03-03T10:00:00.000Z"
            },
            {
              "amount": "-19.99",
              "createdAt": "2026-02-24T10:00:00.000Z"
            },
            {
              "amount": "-19.99",
              "createdAt": "2026-02-23T10:00:00.000Z"
            },
            {
              "amount": "-19.99",
              "createdAt": "2026-02-22T10:00:00.000Z"
            },
            {
              "amount": "1012.00",
              "createdAt": "2026-02-20T12:00:00.000Z"
            }
          ]
        },
        {
          "id": "104",
          "currency": "GBP",
          "balance": "0.00",
          "available": "0.00",
          "transactions": []
        }
      ],
      "monthlyStats": [
        {
          "month": "2025-12",
          "currency": "USD",
          "income": "2500.10",
          "expense": "0.00",
          "count": 1
        },
        {
          "month": "2026-01",
          "currency": "USD",
          "income": "2550.40",
          "expense": "265.66",
          "count": 7
        },
        {
          "month": "2026-02",
          "currency": "EUR",
          "income": "1012.00",
          "expense": "59.97",
          "count": 4
        },
        {
          "month": "2026-02",
          "currency": "USD",
          "income": "226.77",
          "expense": "1212.33",
          "count": 10
        },
        {
          "month": "2026-03",
          "currency": "EUR",
          "income": "20.69",
          "expense": "0.10",
          "count": 3
        },
        {
          "month": "2026-03",
          "currency": "USD",
          "income": "2500.10",
          "expense": "64.50",
          "count": 2
        },
        {
          "month": "2026-12",
          "currency": "USD",
          "income": "0.00",
          "expense": "9.97",
          "count": 1
        }
      ]
    }
  }
}
```

</details>

<details>
<summary>Bob</summary>

```json
{
  "data": {
    "user": {
      "name": "Bob",
      "accounts": [
        {
          "id": "201",
          "currency": "USD",
          "balance": "620.57",
          "available": "560.57",
          "transactions": [
            {
              "amount": "-400.00",
              "createdAt": "2026-04-20T10:00:00.000Z"
            },
            {
              "amount": "400.00",
              "createdAt": "2026-04-05T10:00:00.000Z"
            },
            {
              "amount": "10.00",
              "createdAt": "2026-03-19T10:00:00.000Z"
            },
            {
              "amount": "-60.00",
              "createdAt": "2026-03-18T10:00:00.000Z"
            },
            {
              "amount": "-0.10",
              "createdAt": "2026-03-17T10:00:00.000Z"
            },
            {
              "amount": "-0.10",
              "createdAt": "2026-03-16T10:00:00.000Z"
            },
            {
              "amount": "-0.10",
              "createdAt": "2026-03-15T10:00:00.000Z"
            },
            {
              "amount": "-400.00",
              "createdAt": "2026-03-10T10:00:00.000Z"
            },
            {
              "amount": "-88.88",
              "createdAt": "2026-03-01T07:59:59.999Z"
            },
            {
              "amount": "-500.00",
              "createdAt": "2026-02-18T12:00:00.000Z"
            },
            {
              "amount": "-75.25",
              "createdAt": "2026-02-15T10:00:00.000Z"
            },
            {
              "amount": "150.00",
              "createdAt": "2026-02-14T10:00:00.000Z"
            },
            {
              "amount": "125.00",
              "createdAt": "2026-02-02T10:00:00.000Z"
            },
            {
              "amount": "-250.00",
              "createdAt": "2026-01-20T10:00:00.000Z"
            },
            {
              "amount": "1800.00",
              "createdAt": "2026-01-15T09:00:00.000Z"
            }
          ]
        },
        {
          "id": "202",
          "currency": "EUR",
          "balance": "309.40",
          "available": "309.40",
          "transactions": [
            {
              "amount": "0.10",
              "createdAt": "2026-03-26T10:00:00.000Z"
            },
            {
              "amount": "-0.70",
              "createdAt": "2026-03-25T10:00:00.000Z"
            },
            {
              "amount": "50.00",
              "createdAt": "2026-03-01T10:00:00.000Z"
            },
            {
              "amount": "-200.00",
              "createdAt": "2026-02-19T10:00:00.000Z"
            },
            {
              "amount": "460.00",
              "createdAt": "2026-02-18T12:00:00.000Z"
            }
          ]
        },
        {
          "id": "203",
          "currency": "EUR",
          "balance": "150.00",
          "available": "116.67",
          "transactions": [
            {
              "amount": "100.00",
              "createdAt": "2026-03-04T10:00:00.000Z"
            },
            {
              "amount": "-33.33",
              "createdAt": "2026-03-02T10:00:00.000Z"
            },
            {
              "amount": "-50.00",
              "createdAt": "2026-03-01T10:00:00.000Z"
            },
            {
              "amount": "200.00",
              "createdAt": "2026-02-19T10:00:00.000Z"
            }
          ]
        }
      ],
      "monthlyStats": [
        {
          "month": "2026-01",
          "currency": "USD",
          "income": "1800.00",
          "expense": "250.00",
          "count": 2
        },
        {
          "month": "2026-02",
          "currency": "EUR",
          "income": "460.00",
          "expense": "0.00",
          "count": 1
        },
        {
          "month": "2026-02",
          "currency": "USD",
          "income": "125.00",
          "expense": "575.25",
          "count": 3
        },
        {
          "month": "2026-03",
          "currency": "EUR",
          "income": "0.10",
          "expense": "0.70",
          "count": 2
        },
        {
          "month": "2026-03",
          "currency": "USD",
          "income": "10.00",
          "expense": "489.18",
          "count": 6
        },
        {
          "month": "2026-04",
          "currency": "USD",
          "income": "400.00",
          "expense": "400.00",
          "count": 2
        }
      ]
    }
  }
}
```

</details>

<details>
<summary>Charlie</summary>

```json
{
  "data": {
    "user": {
      "name": "Charlie",
      "accounts": [
        {
          "id": "301",
          "currency": "USD",
          "balance": "1047.23",
          "available": "1047.23",
          "transactions": [
            {
              "amount": "-5000.00",
              "createdAt": "2026-03-03T10:00:00.000Z"
            },
            {
              "amount": "120.00",
              "createdAt": "2026-03-02T10:00:00.000Z"
            },
            {
              "amount": "-120.00",
              "createdAt": "2026-02-06T10:00:00.000Z"
            },
            {
              "amount": "-120.00",
              "createdAt": "2026-02-05T10:00:00.000Z"
            },
            {
              "amount": "-125.00",
              "createdAt": "2026-02-02T10:00:00.000Z"
            },
            {
              "amount": "-77.77",
              "createdAt": "2026-01-22T10:00:00.000Z"
            },
            {
              "amount": "250.00",
              "createdAt": "2026-01-20T10:00:00.000Z"
            },
            {
              "amount": "1000.00",
              "createdAt": "2026-01-01T01:00:00.000Z"
            }
          ]
        },
        {
          "id": "302",
          "currency": "GBP",
          "balance": "0.00",
          "available": "0.00",
          "transactions": [
            {
              "amount": "300.00",
              "createdAt": "2026-03-05T10:00:00.000Z"
            },
            {
              "amount": "300.00",
              "createdAt": "2026-03-04T10:00:00.000Z"
            }
          ]
        }
      ],
      "monthlyStats": [
        {
          "month": "2026-01",
          "currency": "USD",
          "income": "1250.00",
          "expense": "77.77",
          "count": 3
        },
        {
          "month": "2026-02",
          "currency": "USD",
          "income": "0.00",
          "expense": "245.00",
          "count": 2
        },
        {
          "month": "2026-03",
          "currency": "USD",
          "income": "120.00",
          "expense": "0.00",
          "count": 1
        }
      ]
    }
  }
}
```

</details>
