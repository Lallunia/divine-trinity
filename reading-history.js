/* A saved conversation is fetched from the signed-in member's database, without an AI request. */
(function(root){
  "use strict";
  const fields = ["date","time","tmode","place","city","country","tz","timezone","lat","lon","unknownTime"];
  function consentFields(birth, selected, methods){
    if(!selected || !methods.some(m => ["western","thai","bazi","vedic","numerology","fengshui"].includes(m))) return [];
    return fields.filter(k => birth && birth[k] !== undefined && birth[k] !== null && birth[k] !== "");
  }
  async function titles(client, offset){
    const {data, error} = await client.rpc("trn_reading_history", {p_offset:offset});
    if(error) throw error;
    return data || [];
  }
  async function turns(client, owner, session){
    const all = [];
    // Keyset paging keeps the order stable if another device submits while this thread is open.
    for(;;){
      const {data, error} = await client.from("trn_reading_turns")
        .select("id,question,methods,mode,depth,edition,spread,tarot_ticket,draw,reply,used_profile,cost,created_at")
        .eq("user_id", owner).eq("session_id", session).gt("id", all.at(-1)?.id || 0)
        .order("id").limit(100);
      if(error) throw error;
      all.push(...data);
      if(data.length < 100) return all;
    }
  }
  function compactDraw(draw){
    return (draw || []).map(c => ({id:c.card_id, rev:c.orientation === "reversed", pos:c.position || ""}));
  }
  root.DTReadingHistory = {consentFields, titles, turns, compactDraw};
})(globalThis);
