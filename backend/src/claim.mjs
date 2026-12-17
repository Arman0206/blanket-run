import crypto from "node:crypto";
import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import {
  DynamoDBDocumentClient,
  GetCommand,
  TransactWriteCommand,
} from "@aws-sdk/lib-dynamodb";

const ddbClient = new DynamoDBClient({});
const ddb = DynamoDBDocumentClient.from(ddbClient);

const STOCK_TABLE = process.env.STOCK_TABLE || "Stock";
const REQUESTS_TABLE = process.env.REQUESTS_TABLE || "Requests";
const CLAIMS_TABLE = process.env.CLAIMS_TABLE || "Claims";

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

  const { requestId, stockId, qty, volunteer } = body;
  const numericQty = Number(qty);
  if (!requestId || !stockId || !volunteer || !Number.isFinite(numericQty) || numericQty <= 0) {
    return json(400, { error: "Missing or invalid required fields: requestId, stockId, qty, volunteer" });
  }

  const claimId = `clm-${crypto.randomUUID().slice(0, 8)}`;
  const claim = {
    claimId,
    requestId,
    stockId,
    qty: numericQty,
    volunteer,
    status: "active",
    createdAt: new Date().toISOString(),
  };

  try {
    const { Item: request } = await ddb.send(
      new GetCommand({ TableName: REQUESTS_TABLE, Key: { requestId } })
    );
    if (!request) {
      return json(409, { error: "Request not found" });
    }

    await ddb.send(
      new TransactWriteCommand({
        TransactItems: [
          {
            Update: {
              TableName: STOCK_TABLE,
              Key: { stockId },
              UpdateExpression: "SET available = available - :qty",
              ConditionExpression: "attribute_exists(stockId) AND available >= :qty AND #item = :item",
              ExpressionAttributeNames: {
                "#item": "item",
              },
              ExpressionAttributeValues: {
                ":qty": numericQty,
                ":item": request.item,
              },
            },
          },
          {
            Update: {
              TableName: REQUESTS_TABLE,
              Key: { requestId },
              UpdateExpression: "SET #status = :matched, claimedBy = :volunteer, claimId = :claimId",
              ConditionExpression: "attribute_exists(requestId) AND #status = :open AND qty = :qty",
              ExpressionAttributeNames: {
                "#status": "status",
              },
              ExpressionAttributeValues: {
                ":matched": "matched",
                ":open": "open",
                ":qty": numericQty,
                ":volunteer": volunteer,
                ":claimId": claimId,
              },
            },
          },
          {
            Put: {
              TableName: CLAIMS_TABLE,
              Item: claim,
              ConditionExpression: "attribute_not_exists(claimId)",
            },
          },
        ],
      })
    );

    return json(201, claim);
  } catch (err) {
    if (
      err?.name === "TransactionCanceledException" ||
      err?.name === "ConditionalCheckFailedException"
    ) {
      return json(409, { error: "Claim condition failed due to stock, request status, or quantity conflict" });
    }
    console.error("claim.handler error:", err);
    return json(500, { error: "Internal server error" });
  }
}
