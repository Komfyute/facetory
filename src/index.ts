import { Hono } from "hono";
import { handleStoryRequest } from "./story-api.js";

type Bindings = CloudflareBindings & {
  OPENAI_API_KEY?: string;
  OPENAI_MODEL?: string;
  STORY_RATE_LIMIT?: { limit: (input: { key: string }) => Promise<{ success: boolean }> };
};

const app = new Hono<{ Bindings: Bindings }>();

app.post("/api/story", (context) => handleStoryRequest(context.req.raw, context.env));

export default app;
