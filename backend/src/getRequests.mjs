import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import { DynamoDBDocumentClient, ScanCommand } from "@aws-sdk/lib-dynamodb";

const ddbClient = new DynamoDBClient({});
const ddb = DynamoDBDocumentClient.from(ddbClient);

const REQUESTS_TABLE = process.env.REQUESTS_TABLE || "Requests";

const headers = {
  "Content-Type": "application/json",
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "Content-Type,Authorization",
  "Access-Control-Allow-Methods": "GET,POST,OPTIONS",
};

const json = (statusCode, body) => ({
  statusCode,
  headers,
  body: JSON.stringify(body),
});

export async function handler(event) {
  if (event.httpMethod === "OPTIONS") {
    return json(200, {});
  }

  try {
    const res = await ddb.send(new ScanCommand({ TableName: REQUESTS_TABLE }));
    return json(200, { items: res.Items || [] });
  } catch (err) {
    console.error("getRequests.handler error:", err);
    return json(500, { error: "Internal server error" });
  }
}
