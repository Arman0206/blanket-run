import { Agent, tool } from "@strands-agents/sdk";
import { z } from "zod";
import { model, toJson } from "./parse.js";
import { shelters, points } from "./data.js";
import { loadData } from "./db.js";
import { validateMatch } from "./validate.js";

export async function matchRequest(requestId) {
  const { request, stock } = await loadData(requestId);
  if (!request) throw new Error("Request not found");

  const getStock = tool({ name: "getStock", description: "List stock with area",
    inputSchema: z.object({}),
    callback: () => JSON.stringify(stock.map((s) => ({ ...s, area: points[s.pointId] }))) });

  const getRequest = tool({ name: "getRequest", description: "Get the request with shelter area",
    inputSchema: z.object({}),
    callback: () => JSON.stringify({ ...request, area: shelters[request.shelterId] }) });

  const agent = new Agent({ model, printer: false, tools: [getStock, getRequest],
       systemPrompt: 'Pick one stock with the same item and enough quantity, preferring the same area. If the request has lastCancelled, this is a re-plan: say in the reason that the earlier pickup was cancelled and why you chose this stock now. Do not invent why it was cancelled. Reply only with JSON: {"stockId":string|null,"reason":string}' });
  return validateMatch(toJson(await agent.invoke(`Match request ${requestId}`)), request, stock);
}