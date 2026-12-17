import { Agent, BedrockModel } from "@strands-agents/sdk";
import { z } from "zod";

export const model = new BedrockModel({ modelId: process.env.MODEL_ID, region: process.env.AWS_REGION });
export const toJson = (r) => JSON.parse(r.toString().match(/\{[\s\S]*\}/)[0]);

const schema = z.object({ item: z.enum(["blanket", "jacket"]), qty: z.number().int().positive() });

export async function parseRequest(text) {
  const agent = new Agent({ model, printer: false,
    systemPrompt: 'Reply only with JSON: {"item":"blanket"|"jacket","qty":number}. If unclear, use qty 0.' });
  return schema.parse(toJson(await agent.invoke(text)));
}