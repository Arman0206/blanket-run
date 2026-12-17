import { Agent, BedrockModel } from "@strands-agents/sdk";
import { z } from "zod";
if (!process.env.MODEL_ID) throw new Error("Set MODEL_ID");
export const model = new BedrockModel({ modelId: process.env.MODEL_ID, region: process.env.AWS_REGION, maxTokens: 500 });
export const toJson = (r) => JSON.parse(r.toString().match(/\{[\s\S]*\}/)[0]);

const schema = z.object({ item: z.enum(["blanket", "jacket"]), qty: z.number().int().positive() });

export async function parseRequest(text) {
  const agent = new Agent({ model, printer: false,
    systemPrompt: 'Reply only with JSON: {"item":"blanket"|"jacket","qty":number}. If unclear, use qty 0.' });
    const out = schema.safeParse(toJson(await agent.invoke(text)));
  if (!out.success) throw new Error("Please say the item and quantity");
  return out.data;
}