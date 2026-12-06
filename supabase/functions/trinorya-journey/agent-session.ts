/** Server-only adapter for the saved Trinorya agent. No inline agent overrides. */
export const AGENT_ID = "agent_6b11c408952c8191b4eaa7812742fffc";
const PROJECT_ID = "proj_t8jP5NGzUByUqBY9s5a8wQ4T";
const sessions = "https://api.openai.com/v1/agents/sessions";

async function* events(response: Response) {
  if (!response.body || !response.headers.get("content-type")?.includes("text/event-stream")) {
    throw new Error("expected_event_stream");
  }
  const reader = response.body.pipeThrough(new TextDecoderStream()).getReader();
  let buffer = "";
  let data: string[] = [];
  try {
    while (true) {
      const chunk = await reader.read();
      if (chunk.done) return;
      buffer += chunk.value;
      let end;
      while ((end = buffer.indexOf("\n")) >= 0) {
        const line = buffer.slice(0, end).replace(/\r$/, "");
        buffer = buffer.slice(end + 1);
        if (line.startsWith("data:")) data.push(line.slice(5).trimStart());
        if (!line && data.length) {
          const message = data.join("\n");
          data = [];
          if (message === "[DONE]") return;
          yield JSON.parse(message);
        }
      }
    }
  } finally {
    await reader.cancel().catch(() => {});
    reader.releaseLock();
  }
}

function decodeReply(text: string) {
  const reply = JSON.parse(text);
  if (!reply?.answer?.trim() || !Array.isArray(reply.follow_up_questions) ||
      !reply.follow_up_questions.every((q: unknown) => typeof q === "string") ||
      !(reply.team_request_id === null || typeof reply.team_request_id === "string")) {
    throw new Error("invalid_reply");
  }
  return reply;
}
const headersFor = (key: string) => ({
  Authorization: `Bearer ${key}`, "OpenAI-Project": PROJECT_ID,
  "OpenAI-Beta": "agents=v1", "Content-Type": "application/json",
});
const requestTag = (id: string) => `Site consultation request ${id}\n`;
type Progress = (sessionId: string, turnId: string | null) => Promise<void>;
export class UnsettledTurn extends Error {}

// Read-only recovery. Completion must be proven by the root turn's terminal state and its own final message.
export async function recoverAgent(key: string, owner: string, sessionId: string, knownTurn: string | null, id: string) {
  const base = sessions + "/" + encodeURIComponent(sessionId);
  const signal = AbortSignal.timeout(6000);
  const get = async (path: string) => {
    const response = await fetch(base + path, {headers:headersFor(key), signal});
    if(!response.ok) throw Error("recovery_http_" + response.status);
    return response.json();
  };
  const state = await get("");
  if(state.agent?.id !== AGENT_ID || state.metadata?.dt_owner !== owner || state.metadata?.dt_app !== "divine-trinity") {
    throw Error("invalid_conversation");
  }
  let turnId = knownTurn;
  if(!turnId){
    const page = await get("/items?order=desc&limit=100");
    const tagged = page.data?.find((item: any) => item.role === "user" &&
      item.content?.some((part: any) => part.type === "input_text" && part.text?.startsWith(requestTag(id))));
    turnId = tagged?.turn_id || null;
    if(!turnId) return {state:"pending" as const};
  }
  const route = "/turns/" + encodeURIComponent(turnId);
  const turn = await get(route);
  if(turn.id !== turnId || turn.subagent_id) throw Error("invalid_turn");
  if(turn.status === "failed" || turn.status === "cancelled") return {state:"failed" as const};
  if(turn.status !== "completed") return {state:"pending" as const};
  let after = "";
  do {
    const page = await get(route + "/items?order=desc&limit=100" + (after ? "&after=" + encodeURIComponent(after) : ""));
    const final = page.data?.find((item: any) => item.role === "assistant" && item.phase !== "commentary" &&
      (!item.turn_id || item.turn_id === turnId) && Array.isArray(item.content) && item.content.some((p: any) => p.type === "output_text"));
    if(final){
      const text = final.content.filter((p: any) => p.type === "output_text").map((p: any) => p.text).join("");
      const reply = decodeReply(text);
      return {state:"done" as const, result:{sessionId,turnId,model:state.agent.model,reply,textDeltas:0,usage:turn.usage}};
    }
    const next = page.has_more ? page.last_id : "";
    if(next && next === after) throw Error("invalid_cursor");
    after = next;
  } while(after);
  // Persisted items can become visible just after terminal status. Permit another read-only recovery.
  return {state:"pending" as const};
}

// subagentCeiling: server-side hard stop on specialist subagent turns in one request (TRINORYA_SUBAGENT_CEILING).
export async function askAgent(key: string, owner: string, existing: string | null, input: string, requestId: string, checkpoint: Progress,
  limits: { subagentCeiling?: number } = {}) {
  const ceiling = limits.subagentCeiling ?? Infinity;
  let subagentTurns = 0;
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 90000);
  const headers = headersFor(key);
  input = requestTag(requestId) + input;
  let submitted = false;
  async function request(path: string, body?: unknown, extra: Record<string, string> = {}) {
    const response = await fetch(sessions + path, {
      method: body === undefined ? "GET" : "POST", headers: { ...headers, ...extra },
      body: body === undefined ? undefined : JSON.stringify(body), signal: controller.signal,
    });
    if (!response.ok) {
      await response.body?.cancel();
      throw new Error("agents_http_" + response.status);
    }
    return response;
  }

  let sessionId = existing;
  let turnId: string | null = null;
  let model = "";
  try {
    let stream;
    if (existing) {
      if (!/^sess_[a-zA-Z0-9_-]+$/.test(existing)) throw new Error("invalid_conversation");
      const state = await (await request("/" + existing)).json();
      if (state.agent?.id !== AGENT_ID || state.metadata?.dt_owner !== owner ||
          state.metadata?.dt_app !== "divine-trinity") throw new Error("invalid_conversation");
      if (state.status !== "idle") throw new Error("conversation_busy");
      model = state.agent.model;
      // The subscription must be open before sending input. Events are not replayed.
      stream = await request("/" + existing + "/events?stream=true");
      await checkpoint(existing, null);
      submitted = true;
      await (await request("/" + existing + "/events", { events: [{
        type: "agent.session.input.message",
        input: [{ role: "user", content: [{ type: "input_text", text: input }] }],
      }] }, { "Idempotency-Key": requestId })).text();
    } else {
      submitted = true;
      stream = await request("", {
        agent_id: AGENT_ID, environment: { type: "none" }, input, stream: true,
        metadata: { dt_app: "divine-trinity", dt_owner: owner },
      }, {"Idempotency-Key": requestId});
    }
    let finalText = "";
    let textDeltas = 0;
    for await (const event of events(stream)) {
      if (event.type === "agent.session.created") {
        sessionId = event.session.id;
        if (event.session.agent.id !== AGENT_ID) throw new Error("unexpected_agent");
        model = event.session.agent.model;
        if(sessionId) await checkpoint(sessionId, null);
      }
      if (event.type === "error" || ["agent.session.failed", "agent.session.environment.failed"].includes(event.type)) {
        throw new Error("session_failed");
      }
      if (event.type === "agent.session.requires_action") {
        const pending = event.session?.required_actions || [];
        if (!pending.length || pending.some((a: any) => a.type !== "function_call")) {
          throw new Error("unsupported_required_action");
        }
        await (await request("/" + sessionId + "/events", { events: pending.map((a: any) => ({
          type: "agent.session.input.tool_result", turn_id: a.turn_id, call_id: a.call_id, success: false,
          error: "This application function is unavailable on this site.",
        })) })).text();
      }
      if (event.type === "agent.session.turn.created" && event.turn?.subagent_id) {
        // Cost control: stop waiting and release the visitor's reservation when delegation exceeds the ceiling.
        if (++subagentTurns > ceiling) throw new Error("delegation_limit");
      }
      if (event.type === "agent.session.turn.created" && !event.turn.subagent_id) {
        turnId = event.turn.id;
        if(sessionId) await checkpoint(sessionId, turnId);
      }
      if (!turnId || (event.turn_id || event.turn?.id) !== turnId) continue;
      if (event.type === "agent.session.turn.output_text.delta") textDeltas++;
      if (event.type === "agent.session.turn.item.done" && event.item?.role === "assistant" &&
          event.item.phase !== "commentary") {
        finalText = event.item.content.filter((p: any) => p.type === "output_text").map((p: any) => p.text).join("");
      }
      if (["agent.session.turn.failed", "agent.session.turn.cancelled"].includes(event.type)) throw new Error("turn_failed");
      if (event.type === "agent.session.turn.completed") {
        if(!sessionId) throw Error("missing_session_id");
        const reply = decodeReply(finalText);
        return { sessionId, turnId, model, reply, textDeltas, usage: event.turn.usage, subagentTurns };
      }
    }
    throw new Error("incomplete_turn");
  } catch (error) {
    const reason = error instanceof Error ? error.message : "";
    // A definitive rejection or terminal failure can release the reservation immediately.
    if(!submitted || reason === "turn_failed" || reason === "session_failed" || reason === "invalid_reply" || reason === "delegation_limit" ||
       /^agents_http_4\d\d$/.test(reason)) throw error;
    if(sessionId){
      let recovered;
      try { recovered = await recoverAgent(key, owner, sessionId, turnId, requestId); } catch { /* Retry can recover by checkpoint. */ }
      if(recovered?.state === "done") return recovered.result;
      if(recovered?.state === "failed") throw Error("turn_failed");
    }
    throw new UnsettledTurn("awaiting_saved_turn");
  } finally {
    clearTimeout(timeout);
    controller.abort();
  }
}
