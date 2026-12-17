import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import {
  DynamoDBDocumentClient,
  GetCommand,
  TransactWriteCommand,
} from "@aws-sdk/lib-dynamodb";

const endpoint = process.env.DDB_ENDPOINT || process.env.AWS_ENDPOINT_URL_DYNAMODB;
const ddbClient = new DynamoDBClient({
  ...(endpoint ? { endpoint } : {}),
  ...(process.env.AWS_ACCESS_KEY_ID && process.env.AWS_SECRET_ACCESS_KEY
    ? {
        credentials: {
          accessKeyId: process.env.AWS_ACCESS_KEY_ID,
          secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
        },
      }
    : {}),
});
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

  const claimId = event.pathParameters?.id;
  if (!claimId) {
    return json(400, { error: "Missing claim id in path" });
  }

  try {
    const existing = await ddb.send(
      new GetCommand({
        TableName: CLAIMS_TABLE,
        Key: { claimId },
      })
    );

    if (!existing.Item) {
      return json(404, { error: `Claim ${claimId} not found` });
    }

    const claim = existing.Item;
    if (claim.status !== "active") {
      return json(409, { error: `Claim ${claimId} is not active (current status: ${claim.status})` });
    }

    const restoreQty = Number(claim.qty);
    await ddb.send(
      new TransactWriteCommand({
        TransactItems: [
          {
            Update: {
              TableName: CLAIMS_TABLE,
              Key: { claimId },
              UpdateExpression: "SET #status = :cancelled, cancelledAt = :cancelledAt",
              ConditionExpression: "#status = :active",
              ExpressionAttributeNames: {
                "#status": "status",
              },
              ExpressionAttributeValues: {
                ":cancelled": "cancelled",
                ":active": "active",
                ":cancelledAt": new Date().toISOString(),
              },
            },
          },
          {
            Update: {
              TableName: STOCK_TABLE,
              Key: { stockId: claim.stockId },
              UpdateExpression: "SET available = available + :qty",
              ConditionExpression: "attribute_exists(stockId)",
              ExpressionAttributeValues: {
                ":qty": restoreQty,
              },
            },
          },
          {
            Update: {
              TableName: REQUESTS_TABLE,
              Key: { requestId: claim.requestId },
              UpdateExpression: "SET #status = :open REMOVE claimedBy, claimId",
              ConditionExpression: "attribute_exists(requestId)",
              ExpressionAttributeNames: {
                "#status": "status",
              },
              ExpressionAttributeValues: {
                ":open": "open",
              },
            },
          },
        ],
      })
    );

    return json(200, { claimId, status: "cancelled" });
  } catch (err) {
    if (
      err?.name === "TransactionCanceledException" ||
      err?.name === "ConditionalCheckFailedException"
    ) {
      return json(409, { error: `Claim ${claimId} could not be cancelled due to a state conflict` });
    }
    console.error("cancel.handler error:", err);
    return json(500, { error: "Internal server error" });
  }
}
