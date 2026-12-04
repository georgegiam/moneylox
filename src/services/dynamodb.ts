import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { DynamoDBDocumentClient, PutCommand, GetCommand, QueryCommand, DeleteCommand, UpdateCommand } from '@aws-sdk/lib-dynamodb';
import { fetchAuthSession } from 'aws-amplify/auth';

const region = import.meta.env.VITE_AWS_REGION;
const tableName = import.meta.env.VITE_AWS_DYNAMODB_TABLE_NAME;

// Create a DynamoDB client and return it alongside the caller's Cognito
// identity id. Rows are partitioned by this identity id so that an IAM
// policy using ${cognito-identity.amazonaws.com:sub} as a LeadingKeys
// condition can restrict each user to their own rows.
async function getClientAndIdentity() {
  const session = await fetchAuthSession();
  const credentials = session.credentials;
  const identityId = session.identityId;

  if (!credentials || !identityId) {
    throw new Error('No credentials available');
  }

  const client = new DynamoDBClient({
    region,
    credentials,
  });

  return { client: DynamoDBDocumentClient.from(client), identityId };
}

export interface Expense {
  id: string;
  userId: string;
  category: 'fixedCosts' | 'investments' | 'savings' | 'guiltFree';
  name: string;
  amount: number;
  createdAt: string;
}

// Sort-key value used for the per-user settings record (not an expense).
const SETTINGS_KEY = '__SETTINGS__';

// Save the user's monthly salary to their settings record
export async function saveSalary(salary: number): Promise<void> {
  const { client, identityId } = await getClientAndIdentity();

  const command = new PutCommand({
    TableName: tableName,
    Item: {
      userId: identityId,
      expenseId: SETTINGS_KEY,
      salary,
      updatedAt: new Date().toISOString(),
    },
  });

  await client.send(command);
}

// Get the user's saved monthly salary (null if none saved yet)
export async function getSalary(): Promise<number | null> {
  const { client, identityId } = await getClientAndIdentity();

  const command = new GetCommand({
    TableName: tableName,
    Key: {
      userId: identityId,
      expenseId: SETTINGS_KEY,
    },
  });

  const response = await client.send(command);
  const salary = response.Item?.salary;
  return typeof salary === 'number' ? salary : null;
}

// Save an expense to DynamoDB
export async function saveExpense(
  category: string,
  name: string,
  amount: number,
  id: string
): Promise<void> {
  const { client, identityId } = await getClientAndIdentity();

  const expense: Expense = {
    id,
    userId: identityId,
    category: category as Expense['category'],
    name,
    amount,
    createdAt: new Date().toISOString(),
  };

  const command = new PutCommand({
    TableName: tableName,
    Item: {
      ...expense,
      expenseId: id,
    },
  });

  await client.send(command);
}

// Get all expenses for the current user
export async function getUserExpenses(): Promise<Expense[]> {
  const { client, identityId } = await getClientAndIdentity();

  const command = new QueryCommand({
    TableName: tableName,
    KeyConditionExpression: 'userId = :userId',
    ExpressionAttributeValues: {
      ':userId': identityId,
    },
  });

  const response = await client.send(command);
  const items = (response.Items || []).filter(
    (item) => item.expenseId !== SETTINGS_KEY
  );
  return items as Expense[];
}

// Update an expense's name and amount
export async function updateExpense(
  expenseId: string,
  name: string,
  amount: number
): Promise<void> {
  const { client, identityId } = await getClientAndIdentity();

  const command = new UpdateCommand({
    TableName: tableName,
    Key: {
      userId: identityId,
      expenseId,
    },
    UpdateExpression: 'SET #name = :name, #amount = :amount',
    ExpressionAttributeNames: {
      '#name': 'name',
      '#amount': 'amount',
    },
    ExpressionAttributeValues: {
      ':name': name,
      ':amount': amount,
    },
  });

  await client.send(command);
}

// Delete an expense
export async function deleteExpense(expenseId: string): Promise<void> {
  const { client, identityId } = await getClientAndIdentity();

  const command = new DeleteCommand({
    TableName: tableName,
    Key: {
      userId: identityId,
      expenseId,
    },
  });

  await client.send(command);
}
