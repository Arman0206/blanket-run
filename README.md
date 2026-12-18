# Blanket Run
Gets donated blankets and jackets to the right shelter before the cold night.

## Problem
Donations often miss the shelters that need them. Volunteers coordinate over chats, so stock and pickups are hard to track.

## Solution
1. A shelter describes its need in plain words.
2. An AI agent suggests matching stock and explains why.
3. A volunteer claims it, and the stock is reserved.
4. A cancelled claim returns the stock.

## Architecture
```mermaid
flowchart LR
  UI[React] --> API[API Gateway] --> L[Lambda]
  L --> DB[(DynamoDB)]
  L --> A[Strands agent] --> B[Amazon Bedrock]
  A --> DB
```

## Design decision: AI suggests, code decides
Code checks the agent's suggestion. Claims use DynamoDB transactions, so stock cannot be reserved twice for a request.

## Run
- Backend: `cd agent && npm install`, `cd ../backend && npm install`, then `sam build && sam deploy --guided`
- Frontend: set `VITE_API_BASE_URL`, then `cd frontend && npm install && npm run dev`

## Status
Claim and cancel tested locally. AWS amplify deployment and Bedrock testing pending.
