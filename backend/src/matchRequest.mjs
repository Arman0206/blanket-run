import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import { DynamoDBDocumentClient, GetCommand, ScanCommand } from "@aws-sdk/lib-dynamodb";
import { matchRequest } from "../../agent/index.js";
import { validateMatch } from "../../agent/validate.js";

const ddb = DynamoDBDocumentClient.from(new DynamoDBClient({}));
const STOCK_TABLE = process.env.STOCK_TABLE || "Stock";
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

  const requestId = event.pathParameters?.id;
  if (!requestId) {
    return json(400, { error: "Missing request id in path" });
  }

  try {
    const [{ Item: request }, stockRes] = await Promise.all([
      ddb.send(new GetCommand({ TableName: REQUESTS_TABLE, Key: { requestId } })),
      ddb.send(new ScanCommand({ TableName: STOCK_TABLE })),
    ]);

    if (!request) {
      return json(404, { error: `Request ${requestId} not found` });
    }

    const liveStock = stockRes.Items || [];
    const suggestion = await matchRequest(requestId);
    const validated = validateMatch(suggestion, request, liveStock);

    return json(200, {
      requestId,
      suggestion: validated,
      stockCount: liveStock.length,
    });
  } catch (err) {
    console.error("matchRequest.handler error:", err);
    return json(500, { error: err?.message || "Internal server error" });
  }
}
