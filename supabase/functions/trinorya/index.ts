// Supabase Edge Function "trinorya". Logiken finns i handler.ts.
// Hemligheter: OPENAI_API_KEY (läggs in av Bow i Supabase). SUPABASE_URL och SUPABASE_SERVICE_ROLE_KEY finns automatiskt.
import { handle } from "./handler.ts";

Deno.serve((req: Request) => handle(req, Deno.env.toObject()));
