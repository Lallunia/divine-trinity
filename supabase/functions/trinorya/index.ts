// Supabase Edge Function "trinorya". The logic is in handler.ts, knowledge retrieval in knowledge.ts.
// Secrets: OPENAI_API_KEY (added by Bow in Supabase). SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY exist automatically.
import { handle } from "./handler.ts";

Deno.serve((req: Request) => handle(req, Deno.env.toObject()));
