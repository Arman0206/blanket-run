import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import { DynamoDBDocumentClient, GetCommand, ScanCommand } from "@aws-sdk/lib-dynamodb";

const db = DynamoDBDocumentClient.from(new DynamoDBClient({}));

export async function loadData(requestId) {
  const { Item: request } = await db.send(new GetCommand({
    TableName: process.env.REQUESTS_TABLE || "Requests", Key: { requestId } }));
  const { Items: stock = [] } = await db.send(new ScanCommand({
    TableName: process.env.STOCK_TABLE || "Stock" }));
  return { request, stock };
}