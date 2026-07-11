# El7a2ha Frontend User Stories

## Admin Monitoring

### Story: System Overview
As an admin operations user, I want to see platform health in one dashboard so that I can detect incidents quickly.

Acceptance criteria:
- show API uptime, database health, Redis health
- show queue backlog and failed jobs
- show failed notifications and payment failure rate
- show active incidents and recent incident timeline

### Story: Job Queue Triage
As an admin operations user, I want to inspect queued and failed jobs so that I can retry stuck work.

Acceptance criteria:
- list jobs by status and type
- show attempts, last error, scheduled run time
- allow retry for failed jobs

### Story: Alert Rule Management
As a technical admin, I want to manage alert thresholds so that system degradation is visible early.

Acceptance criteria:
- list alert rules
- create alert rules with metric, operator, threshold, escalation target

## Support

### Story: Consumer Support Inbox
As a consumer, I want to see my support tickets so that I can track issue resolution.

Acceptance criteria:
- list my tickets
- filter by status
- open ticket details and message timeline

### Story: Admin Support Workspace
As a support admin, I want to inspect and update tickets so that I can resolve issues efficiently.

Acceptance criteria:
- list tickets with status, priority, and issue type
- open ticket detail
- add internal or public messages
- update priority, status, and assignment

## Loyalty

### Story: Rewards Home
As a consumer, I want to see my points, tier, and referral status so that I understand my reward progress.

Acceptance criteria:
- show points balance and tier
- show recent loyalty events
- show referral history

### Story: Reward Redemption
As a consumer, I want to redeem rewards so that I can convert points into value.

Acceptance criteria:
- submit redemption points and description
- refresh history after redemption

## Payouts

### Story: Merchant Earnings Overview
As a merchant, I want to see my balance and pending payouts so that I understand my cash flow.

Acceptance criteria:
- show current balance
- show pending payouts
- show most recent payout

### Story: Merchant Ledger
As a merchant, I want to inspect my transaction ledger so that I can verify deductions and adjustments.

Acceptance criteria:
- list ledger entries
- show entry type, amount, description, and related payout or order context

## Logistics

### Story: Consumer Order Tracking
As a consumer, I want to track my order state so that I know when to go for pickup.

Acceptance criteria:
- show timeline of order tracking events
- show latest readiness message
- show estimated ready time when available

### Story: Merchant Live Queue
As a merchant, I want to manage the live pickup queue so that I can update customers accurately.

Acceptance criteria:
- list live orders with logistics status
- update readiness, delay, or pickup progress

## Communications

### Story: Notification Inbox
As a user, I want to review notification history so that I do not miss operational updates.

Acceptance criteria:
- list notifications
- filter by category/channel
- mark a notification as read

### Story: Notification Preferences
As a user, I want to control my communication preferences so that I only receive useful alerts.

Acceptance criteria:
- toggle push, email, SMS preferences
- set quiet hours

