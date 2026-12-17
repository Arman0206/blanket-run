import { DynamoDBClient } from "../backend/node_modules/@aws-sdk/client-dynamodb/dist-cjs/index.js";
import lib from "../backend/node_modules/@aws-sdk/lib-dynamodb/dist-cjs/index.js";

const db = lib.DynamoDBDocumentClient.from(new DynamoDBClient({}));
const rows = [["st1","p1","blanket",40], ["st2","p2","blanket",100], ["st3","p2","jacket",15], ["st4","p1","jacket",25]];

for (const [stockId, pointId, item, available] of rows)
  await db.send(new lib.PutCommand({ TableName: process.env.STOCK_TABLE, Item: { stockId, pointId, item, available } }));
console.log("Loaded", rows.length);