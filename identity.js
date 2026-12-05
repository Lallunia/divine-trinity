/* Private original assignments, versioned separately from editable birth profiles. */
(function(root){
  const validId = /^(?:MA(?:0[0-9]|1[0-9]|2[01])|(?:CU|SW|WA|PE)(?:0[1-9]|1[0-4]))$/;
  function valid(card, role){
    return !!card && card.version === 1 && card.role === role && validId.test(card.id)
      && card.edition === "celestial-genesis" && typeof card.assignedAt === "string" && Number.isFinite(Date.parse(card.assignedAt))
      && typeof card.reason === "string" && card.reason.length > 0 && card.reason.length <= 1500
      && ["en","th","zh","zht"].includes(card.language);
  }
  function validTrio(cards){
    return Array.isArray(cards) && cards.length === 3 && cards.every(valid);
  }
  function snapshot(item, lang, reason){
    if(item.how === "chart_v2"){
      const {how, pattern, sourceRow, evidence, precision, goal, goalUsed} = item;
      return {version:1, explanationVersion:3, edition:"celestial-genesis", method:item.method, id:item.id, role:item.role,
        basis:{how, pattern, sourceRow, evidence, precision, zodiac:"western_tropical", houseSystem:"whole_sign",
          node:"mean", natalScore:item.natalScore, score:item.score, goal:goalUsed ? goal:null, goalUsed},
        language:lang, reason, assignedAt:new Date().toISOString()};
    }
    return {version:1, explanationVersion:2, edition:"celestial-genesis", method:"preview-natal-correspondence-v1",
      id:item.id, role:item.role, basis:{k:item.k, s:item.s, how:item.how},
      language:lang, reason, assignedAt:new Date().toISOString()};
  }
  function originalReason(card, lang, translate){
    if(lang === card.language || !card.basis) return card.reason;
    return translate(Object.assign({id:card.id, role:card.role}, card.basis)) || card.reason;
  }
  // These two input cases were saved as Venus matches by the original preview.
  function needsTieCorrection(card){
    return card?.method === "preview-natal-correspondence-v1" && card.role === 2 && card.id === "MA04"
      && card.basis?.k === "venus" && card.basis.how === "planet" && [1,6].includes(card.basis.s);
  }
  function needsRulerCorrection(card){
    return card?.method === "preview-natal-correspondence-v1" && card.explanationVersion == null
      && card.role === 1 && card.basis?.k === "asc" && card.basis.how === "planet"
      && Number.isInteger(card.basis.s) && card.basis.s >= 0 && card.basis.s < 12;
  }
  async function loadOriginals(client, userId, candidates){
    const table = () => client.from("dt_identity_assignments");
    const read = async () => {
      const {data, error} = await table().select("assignment").eq("user_id", userId).maybeSingle();
      if(error) throw error;
      if(data && !validTrio(data.assignment)) throw new Error("Unreadable original assignment");
      return data ? data.assignment : null;
    };
    const saved = await read();
    if(saved || !validTrio(candidates)) return saved;
    const {error} = await table().insert({user_id:userId, assignment:candidates});
    if(error && error.code !== "23505") throw error;
    // The first successful insert also wins when two devices open the account together.
    return error ? read() : candidates;
  }
  root.DTIdentity = {valid, validTrio, snapshot, originalReason, needsTieCorrection, needsRulerCorrection, loadOriginals};
})(typeof window !== "undefined" ? window : globalThis);
