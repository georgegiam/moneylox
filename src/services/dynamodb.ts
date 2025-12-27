import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { DynamoDBDocumentClient, PutCommand, QueryCommand, DeleteCommand } from '@aws-sdk/lib-dynamodb';
import { fetchAuthSession } from 'aws-amplify/auth';

const region = import.meta.env.VITE_AWS_REGION;
const tableName = import.meta.env.VITE_AWS_DYNAMODB_TABLE_NAME;

// Create DynamoDB client
async function getDynamoDBClient() {
  const session = await fetchAuthSession();
  const credentials = session.credentials;

  if (!credentials) {
    throw new Error('No credentials available');
  }

  const client = new DynamoDBClient({
    region,
    credentials,
  });

  return DynamoDBDocumentClient.from(client);
}

export interface Expense {
  id: string;
  userId: string;
  category: 'fixedCosts' | 'investments' | 'savings' | 'guiltFree';
  name: string;
  amount: number;
  createdAt: string;
}

// Save an expense to DynamoDB
export async function saveExpense(
  userId: string,
  category: string,
  name: string,
  amount: number,
  id: string
): Promise<void> {
  const client = await getDynamoDBClient();

  const expense: Expense = {
    id,
    userId,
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

// Get all expenses for a user
export async function getUserExpenses(userId: string): Promise<Expense[]> {
  const client = await getDynamoDBClient();

  const command = new QueryCommand({
    TableName: tableName,
    KeyConditionExpression: 'userId = :userId',
    ExpressionAttributeValues: {
      ':userId': userId,
    },
  });

  const response = await client.send(command);
  return (response.Items || []) as Expense[];
}

// Delete an expense
export async function deleteExpense(userId: string, expenseId: string): Promise<void> {
  const client = await getDynamoDBClient();

  const command = new DeleteCommand({
    TableName: tableName,
    Key: {
      userId,
      expenseId,
    },
  });

  await client.send(command);
}
