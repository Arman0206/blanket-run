import { Agent, tool } from "@strands-agents/sdk";
import { z } from "zod";
import { model, toJson } from "./parse.js";
import { stock, requests, shelters, points } from "./data.js";
import { validateMatch } from "./validate.js";

const getStock = tool({ name: "getStock", description: "List stock with area",
  inputSchema: z.object({}),
  callback: () => JSON.stringify(stock.map((s) => ({ ...s, area: points[s.pointId] }))) });

const getRequest = tool({ name: "getRequest", description: "Get a request with shelter area",
  inputSchema: z.object({ requestId: z.string() }),
  callback: ({ requestId }) => {
    const r = requests.find((x) => x.requestId === requestId);
    return JSON.stringify(r ? { ...r, area: shelters[r.shelterId] } : null);
  } });

export async function matchRequest(requestId) {
  const request = requests.find((x) => x.requestId === requestId);
  if (!request) throw new Error("Request not found");
  const agent = new Agent({ model, printer: false, tools: [getStock, getRequest],
    systemPrompt: 'Pick one stock with the same item and enough quantity, preferring the same area. Reply only with JSON: {"stockId":string|null,"reason":string}' });
  return validateMatch(toJson(await agent.invoke(`Match request ${requestId}`)), request, stock);
}