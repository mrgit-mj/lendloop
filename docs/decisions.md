# Design decisions

The main choices in LendLoop, the alternatives, and what each choice costs. The tables and functions are in the [backend reference](backend.md).

## Services

### Convex in the cloud, n8n in Docker, connected by a tunnel

Convex has to call an n8n webhook, but it cannot reach `localhost`. A Cloudflare quick tunnel solves this, and n8n runs from a docker-compose file without another account.

- **Alternatives:** running Convex locally too, which is in beta and depends more on the machine, or n8n Cloud, which needs another account.
- **Cost:** the address changes when the tunnel restarts, and the n8n login page is public while it runs.

### Emails go to Mailpit

Mailpit is a fake inbox that runs in Docker. The messages are real, but no email leaves the machine. Production would use a real email provider.

### Convex waits until n8n has sent the email

n8n answers only after the mail server accepts the email, so `sent` means what it says. Convex waits in the background for up to 30 seconds, and the user never waits.

- **Alternative:** n8n answers immediately and reports the result later. That suits slow work or high volume, but needs a job that finds messages that never got a result.
- **Cost:** if n8n takes longer than 30 seconds but still sends the email, the retry sends it twice.

## Users and permissions

### Roles are stored in Convex, not in Clerk

Clerk proves who a user is. Convex stores what they can do, so permission checks use the current role and all rules are in one place.

- **Alternative:** role data inside the Clerk token. Changes would apply only after the token refreshes.

### Two roles, and Trusted Lender is a badge

A user is a `user` or an `admin`. Trusted Lender is a separate flag, because it says something about a person and gives no permissions. Owner and borrower are not roles either: Convex checks them against the tool or loan each time.

### Accounts are synced by a webhook, with the app as a fallback

Clerk calls Convex when an account is created, changed or deleted. The app also saves the user on page load, because webhooks can arrive late. Old or repeated events change nothing, and no event can restore a deleted user.

### Usernames are public, emails are private

Neighbors need a name for each other, and it must not be an email address. A username is unique, and can't be changed, so an owner always knows who has their tool. It is needed only to list or borrow.

### Admins do not act for owners

Admins can remove listings, see all loans and mark Trusted Lenders. They cannot edit someone's tool or answer their requests. There is one exception: an admin can mark a loan as returned if the owner's account was deleted, because nobody else could close it.

### Deleting an account erases the email

The user is hidden and their tools are unlisted. Loans that have not started are closed. The row and username stay, so past loans keep their details.

- **Cost:** someone who deletes their account while holding a tool gets no reminders. The owner still sees the loan as overdue.

## Tools and loans

### Unlisting and deleting are different

An unlisted tool is hidden from neighbors but can be listed again, and approved loans continue. A deleted tool is gone for its owner. A tool that is out cannot be deleted, so it is only unlisted.

- **Cost:** deleting a tool also declines approved loans that have not started. Those borrowers are notified.

### Several people can request the same dates

The owner can choose between them. Approving one request declines the pending ones that overlap it, in the same transaction, so a tool is never promised twice.

### The owner marks a loan as returned

The owner knows whether the tool is back. A borrower could otherwise close their own overdue loan.

### Only one loan per tool is active

An approved loan starts by itself on its start date. If the previous borrower still has the tool, the next loan waits, is never overdue and gets no reminders. If its dates pass completely, it becomes `missed`.

- **Alternative:** the owner confirms each handover. This is closer to real life, but a forgotten click would mean no overdue reminder.
- **Cost:** if a borrower never picks the tool up, the owner still has to mark it as returned.

### Overdue is calculated, not stored

`borrowed`, `overdue` and `waiting for return` come from the loan dates, so they are always right and no job has to update them.

## Interface

### Logic and visuals are separate

`components/features/` loads data and runs actions. `components/views/` only draws what it is given. The design can change without touching the logic.

### shadcn/ui components

They are copied into the repository, so every detail can be changed, and they match Clerk's own shadcn theme.

### Loan cards show the last email

Both people on a loan can see that a reminder was sent, or that it failed. This also shows failures that n8n cannot report because it is unreachable.

### Data loads in the browser

This is Convex's default, and pages update live. The first load waits for Clerk, and a list loads again when you return to its page. Loading the first items on the server and keeping lists in memory would make this faster.
