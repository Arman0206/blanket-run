import crypto from "node:crypto";
import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import { DynamoDBDocumentClient, PutCommand } from "@aws-sdk/lib-dynamodb";
import { parseRequest } from "../../agent/index.js";

const ddb = DynamoDBDocumentClient.from(new DynamoDBClient({}));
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

  let body;
  try {
    body = typeof event.body === "string" ? JSON.parse(event.body || "{}") : event.body || {};
  } catch {
    return json(400, { error: "Invalid JSON body" });
  }

  const rawText = body.text ?? body.prompt ?? body.message ?? body.requestText;
  if (!rawText || typeof rawText !== "string") {
    return json(400, { error: "Missing request text" });
  }

  try {
    const parsed = await parseRequest(rawText);
    const requestId = body.requestId || `req-${crypto.randomUUID().slice(0, 8)}`;
    const item = {
      requestId,
      shelterId: body.shelterId || "s1",
      item: parsed.item,
      qty: parsed.qty,
      neededBy: body.neededBy || new Date(Date.now() + 86400000).toISOString().slice(0, 10),
      status: "open",
      rawText,
      createdAt: new Date().toISOString(),
    };

    await ddb.send(
      new PutCommand({
        TableName: REQUESTS_TABLE,
        Item: item,
        ConditionExpression: "attribute_not_exists(requestId)",
      })
    );

    return json(201, item);
  } catch (err) {
    if (err?.name === "ConditionalCheckFailedException") {
      return json(409, { error: "Request already exists" });
    }
    if (err?.message?.includes("Please say the item and quantity")) {
      return json(400, { error: err.message });
    }
    console.error("createRequest.handler error:", err);
    return json(500, { error: err?.message || "Internal server error" });
  }
}
