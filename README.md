# Moneylox

A personal budgeting web app built around a conscious-spending plan: enter your
monthly income, add expenses across four buckets, and see how your spending
compares to recommended percentage targets in real time. Export a summary to PDF.

The four categories and their recommended shares of income:

| Category      | Recommended % of income |
| ------------- | ----------------------- |
| Fixed costs   | 50–55%                  |
| Investments   | 5–10%                   |
| Savings       | 5–10%                   |
| Guilt-free    | 20–25%                  |

## Tech stack

- **React 19** + **TypeScript** + **Vite**
- **Bootstrap 5** for styling (loaded via CDN in `index.html`)
- **AWS Amplify + Amazon Cognito** for authentication
- **Amazon DynamoDB** for expense storage (accessed with temporary credentials
  vended by a Cognito Identity Pool)
- **jsPDF** for PDF export
- **React Router** for routing

## Prerequisites

- Node.js 18+ and npm
- An AWS account with the backend resources below provisioned

### AWS backend

The app expects these resources to already exist:

1. **Cognito User Pool** — email sign-in, with email verification by code.
   Password policy: min 8 chars, upper + lower + number + special.
2. **Cognito User Pool App Client** — public client (no secret).
3. **Cognito Identity Pool** — linked to the User Pool, configured to grant the
   authenticated role permission to call DynamoDB.
4. **DynamoDB table** with:
   - Partition key: `userId` (String)
   - Sort key: `expenseId` (String)
5. **IAM authenticated role** whose policy allows `dynamodb:PutItem`,
   `dynamodb:Query`, and `dynamodb:DeleteItem` on the table. Scope it to the
   caller with a condition on `dynamodb:LeadingKeys` = `${cognito-identity.amazonaws.com:sub}`
   so each user can only read/write their own rows.

## Getting started

```bash
# 1. Install dependencies
npm install

# 2. Configure environment
cp .env.example .env
# then fill in the values from your AWS setup

# 3. Run the dev server
npm run dev
```

### Environment variables

All are client-side (`VITE_` prefix) and hold non-secret identifiers only — see
`.env.example`.

| Variable                        | Description                              |
| ------------------------------- | ---------------------------------------- |
| `VITE_AWS_REGION`               | AWS region of your resources             |
| `VITE_AWS_USER_POOL_ID`         | Cognito User Pool ID                      |
| `VITE_AWS_USER_POOL_CLIENT_ID`  | Cognito User Pool App Client ID           |
| `VITE_AWS_IDENTITY_POOL_ID`     | Cognito Identity Pool ID                  |
| `VITE_AWS_DYNAMODB_TABLE_NAME`  | DynamoDB table name                       |

## Scripts

| Command           | Description                          |
| ----------------- | ------------------------------------ |
| `npm run dev`     | Start the Vite dev server            |
| `npm run build`   | Type-check and build for production  |
| `npm run preview` | Preview the production build locally |
| `npm run lint`    | Run ESLint                           |

## License

[MIT](LICENSE)
