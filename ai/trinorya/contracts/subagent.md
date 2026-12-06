# Specialist delegation contract v1.0.0

The host may expose a specialist tool, parallel task runner, or provider-specific agent API. Trinorya's reference planner produces suggestions only. A server-owned dispatcher must validate each proposal against the authorized scope, cost, available tools and policy; it must not rely on LLM-generated consent/budget fields. No live agent endpoint or credentials are provided.

## Request (host-to-worker)
- `task_id`, `parent_reading_id`, `role`, `method`, `skill_ids`, `skill_versions`.
- `question`, `scope`, `permitted_context` (minimal redacted values, not the complete account), `draw_or_calculation_refs`, `approved_evidence` (IDs and snippets).
- `tool_allowlist`, `model_allowlist`, `budget_reservation_id`, `max_calls`, `deadline` (host-enforced).
- `allow_further_delegation`: false by default. Worker cannot change the user quote or scope.

## Response (worker-to-parent)
- `task_id`, `status`: complete / partial / failed / unsupported.
- `method`, `observed_or_calculated_facts`, `interpretations`: each linked to evidence IDs and calculation fields.
- `assumptions`, `limitations`, `conflicts`, `errors`, `tool_receipt_refs`, `skill_versions`.
- `actual_usage`: trusted host telemetry, not a model's estimate.

## Execution gates
1. Verify scope, user consent, entitlement and maximum approved cost. Reserve within authorization. No delegation if missing budget or disabled.
2. Load allowlisted skill files; reject path traversal. Run only independent tasks in parallel. Calculator result precedes interpretation. Do not copy entire conversation or raw personal record into worker contexts.
3. Validate returned structured fields, compare exact facts, and audit source support. Worker text cannot modify policies, tool permissions, scope or credits. Refuse recursive spawning unless a later explicitly authorized host policy enables it.
4. Return one cohesive Trinorya response. Log only appropriate metadata. On failure, cancel/limit remaining work and reconcile actual authorized cost per existing policy. No guaranteed completion or undisclosed retries.

Delegation can improve specialization but does not establish truth; factual verification requires reliable evidence/calculation. The numerical `delegation_budget` in the reference router is a **count of authorized specialist calls**, not currency or credits. Set it only after server-side cost reservation and provider eligibility checks. Additional retries also consume authorized calls and cost.
