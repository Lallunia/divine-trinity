# Reading output contract v1.0.0

The following fields can map to the website and chat. The host chooses its transport and schema implementation.

- `reading_id`, `status`: complete / partial / needs_input / needs_consent / unsupported / failed.
- `methods`: ordered array; `mode`: reading / education / comparison / explicitly_combined / product_specific.
- `question`, `summary` (direct, accessible answer), `sections` (method, topic, interpretation, evidence references, alternatives), `reflection` (practical and non-coercive).
- `evidence`: observed card/position/orientation, user-stated fact, calculation field and calculation ID, or reviewed knowledge entry ID/version/source locator. Each claim can reference one or more items; do not make up identifiers.
- `limitations`, `input_precision`, `calculation_status`, `unavailable_fields`, `method_settings`, `knowledge_version`, `skill_versions`.
- `followups`: up to three relevant options plus own input; options do not execute or charge. `credit_quote` only from host if applicable; separate explicit consent for additional scope.

User-visible content can show brief interpretation first, then expandable evidence, method details, and limitations. Do not expose private prompts, internal chain-of-thought, raw cost accounting or other users' data. Subagent reports are not directly displayed or considered evidence solely because a specialist generated them.
