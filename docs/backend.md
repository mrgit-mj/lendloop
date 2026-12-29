# Backend reference

The tables, functions and endpoints in [convex/](../convex). The reasons behind them are in [decisions.md](decisions.md).

- [Tables](#tables)
- [Functions the app calls](#functions-the-app-calls)
- [HTTP endpoints](#http-endpoints)
- [Webhook from Convex to n8n](#webhook-from-convex-to-n8n)
- [Commands](#commands)

## Tables

Convex adds `_id` and `_creationTime` to every row. A `?` marks an optional field.

```mermaid
erDiagram
  users ||--o{ items : owns
  items ||--o{ loans : "is lent in"
  users ||--o{ loans : borrows
  loans ||--o{ notifications : "has emails"
```

### users

Copied from Clerk, plus what the user is allowed to do.

| Field | Type | Notes |
|---|---|---|
| `clerkId` | string | The user's ID in Clerk |
| `username?` | string | Unique, set once. Needed to list or borrow |
| `email` | string | Private, only for notifications. Erased when the account is deleted |
| `role` | `user`, `admin` | |
| `isTrustedLender` | boolean | A badge set by admins. It gives no permissions |
| `lastClerkEventAt?` | number | Used to ignore older webhook events |
| `deletedAt?` | number | Set when the account is deleted. The row stays, so past loans keep their details |

Indexes: `clerkId`, `username`

### items

The real tools.

| Field | Type | Notes |
|---|---|---|
| `ownerId` | ID of a user | |
| `name` | string | Up to 80 characters |
| `category` | `power tools`, `garden`, `kitchen`, `camping`, `other` | |
| `condition` | `like new`, `good`, `worn` | |
| `description` | string | Up to 500 characters |
| `isListed` | boolean | Whether neighbors can see and request it |
| `deletedAt?` | number | Hidden from its owner too, but kept for past loans |

Indexes: `ownerId`, `isListed` + `category`

### loans

A borrow request, and the loan it becomes once approved.

| Field | Type | Notes |
|---|---|---|
| `itemId` | ID of an item | |
| `ownerId` | ID of a user | Copied from the item, to look up incoming requests |
| `borrowerId` | ID of a user | |
| `startDate`, `endDate` | `YYYY-MM-DD` | In UTC. Both days are part of the loan |
| `status` | `pending`, `approved`, `declined`, `cancelled`, `returned`, `missed` | `missed`: the dates passed while the tool was still out |

Indexes: `itemId` + `status`, `ownerId`, `borrowerId`, `status` + `endDate`

**Calculated, never stored:** an approved loan is shown as `borrowed`, `overdue` or `waiting for return`, depending on the date and on the tool's other loans. Together with the stored statuses, this is the loan's `state`.

### notifications

One row per email.

| Field | Type | Notes |
|---|---|---|
| `loanId` | ID of a loan | |
| `type` | `requested`, `approved`, `declined`, `cancelled`, `returned`, `missed`, `overdue` | |
| `key` | string | `<type>:<loanId>`, or `overdue:<loanId>:<date>` for reminders. Prevents duplicates |
| `status` | `pending`, `sent`, `failed` | |
| `sentAt?` | number | |

Indexes: `key`, `loanId`

## Functions the app calls

The browser calls these through the Convex client. If a call is refused, it gets an error with a message written for the user.

**Access**
- **Public:** anyone.
- **User:** signed in, otherwise "You are not signed in."
- **Username:** signed in and has chosen a username, otherwise "Choose a username first."
- **Admin:** has the admin role, otherwise "Only admins can do this."

`today` is the browser's date in UTC. For the two tool lists, a date more than one day off is replaced with the real one.

### Queries

| Function | Access | Arguments | Returns |
|---|---|---|---|
| `items.listPublic` | Public | `today` | Available tools: `name`, `category` |
| `items.list` | User | `today`, `category?` | Listed tools: `_id`, `name`, `category`, `condition`, `description`, `status` (`available`, `borrowed`, `overdue`), `ownerUsername`, `isTrustedLender`, `isMine` |
| `items.listMine` | User | none | Your tools: `_id`, `name`, `category`, `condition`, `description`, `isListed` |
| `loans.listMyRequests` | User | `today` | Your requests: `_id`, `itemName`, `ownerUsername`, `startDate`, `endDate`, `state`, `lastEmail` |
| `loans.listIncoming` | User | `today` | Requests for your tools: the same, with `borrowerUsername` instead of `ownerUsername` |
| `users.current` | Public | none | `username?` and `role`, or `null` if not signed in |
| `admin.listLoans` | Admin | `today` | All loans: both usernames, the other loan fields above, and `ownerDeleted` |
| `admin.listListings` | Admin | none | Listed tools: `_id`, `name`, `category`, `ownerUsername` |
| `admin.listLenders` | Admin | none | Users with a tool: `_id`, `username`, `isTrustedLender` |

`lastEmail` is `null` or `{ type, status, sentAt? }`. No query returns an email address. Except for `items.listMine`, lists read at most 100 rows.

### Mutations

These return `null` unless noted.

| Function | Access | Arguments | Refused when |
|---|---|---|---|
| `users.syncCurrent` | Signed in with Clerk | none | The token has no email, or the account was deleted |
| `users.setUsername` | User | `username` | Already set, invalid or taken |
| `items.create` | Username | `name`, `category`, `condition`, `description` | A field is empty or too long. Returns the new item's ID |
| `items.update` | Owner of the tool | `itemId` and the same fields | The same |
| `items.removeListing` | Owner of the tool | `itemId`, `deleteItem` | Never for your own tool. Returns `{ deleted }`, which is `false` if the tool is borrowed |
| `items.relist` | Owner of the tool | `itemId` | Never for your own tool |
| `loans.request` | Username | `itemId`, `startDate`, `endDate` | It is your own tool, it is not listed, the dates are invalid, or they overlap an approved loan or your own pending request |
| `loans.cancel` | Borrower | `loanId` | The request is not pending |
| `loans.approve` | Owner of the tool | `loanId` | Not pending, dates passed, or they overlap an approved loan. Declines overlapping pending requests |
| `loans.decline` | Owner of the tool | `loanId` | The request is not pending |
| `loans.markReturned` | Owner of the tool | `loanId` | The tool is not out on this loan |
| `admin.removeListing` | Admin | `itemId` | The tool is not listed |
| `admin.setTrustedLender` | Admin | `userId`, `isTrustedLender` | The user was deleted |
| `admin.markReturned` | Admin | `loanId` | The owner still has an account, or the tool is not out on this loan |

Someone else's tool or loan gives the same "not found" error as one that does not exist.

## HTTP endpoints

On the deployment's `.convex.site` address. All three are `POST`.

### `/clerk-webhook`

Clerk calls it for `user.created`, `user.updated` and `user.deleted`. It checks Clerk's signature.

| Response | Meaning |
|---|---|
| `200` | Saved, or an event we don't use |
| `400` | Invalid signature |
| `422` | The user has no primary email |
| `500` | `CLERK_WEBHOOK_SIGNING_SECRET` is not set |

### Signed calls from n8n

The next two endpoints need these headers:

| Header | Value |
|---|---|
| `X-LendLoop-Timestamp` | Current time in milliseconds |
| `X-LendLoop-Signature` | HMAC-SHA256 of `<timestamp>.<raw body>` as lowercase hex, with `N8N_CALLBACK_SECRET` |

A wrong signature, or a timestamp more than 5 minutes off, gives `401`.

### `/n8n/overdue-loans`

Returns the overdue loans that still need a reminder today, and saves a `pending` notification for each. The body is `{}`.

```json
{
  "loans": [
    {
      "notificationId": "…",
      "borrowerEmail": "sam@example.com",
      "ownerUsername": "alex",
      "itemName": "Cordless drill",
      "endDate": "2026-12-24"
    }
  ]
}
```

It is a `POST` because it saves rows. Calling it again on the same day adds no rows and leaves out reminders already sent.

### `/n8n/reminder-status`

Saves the result of one reminder. It can be repeated safely, and a late `failed` never replaces `sent`.

```json
{ "notificationId": "…", "status": "sent" }
```

| Response | Meaning |
|---|---|
| `200` | Saved: `{ "status": "sent" }` |
| `400` | Not JSON, or invalid fields |
| `401` | Invalid signature |
| `404` | No reminder with that ID |

## Webhook from Convex to n8n

Convex sends a `POST` to `N8N_WEBHOOK_URL` for each new request and status change. It has the same two headers, signed with `N8N_WEBHOOK_SECRET`.

```json
{
  "notificationId": "…",
  "type": "approved",
  "recipientEmail": "sam@example.com",
  "otherUsername": "alex",
  "itemName": "Cordless drill",
  "startDate": "2026-12-20",
  "endDate": "2026-12-24"
}
```

The owner gets `requested` and `cancelled`. The borrower gets the rest.

| Response from n8n | What Convex does |
|---|---|
| `200`, after the email was sent | Marks it `sent` |
| Anything else, or nothing within 30 seconds | Tries again after 10 seconds, 1 minute, 5 minutes and 30 minutes, then marks it `failed` |

## Commands

Internal functions. The app cannot call them, only the Convex command line can.

| Command | What it does |
|---|---|
| `npx convex run admin:makeAdmin '{"username": "..."}'` | Makes a user an admin |
| `npx convex run seed:run '{"username": "..."}'` | Adds demo neighbors, tools and loans around that user |
| `npx convex run seed:clear` | Removes the demo data |
