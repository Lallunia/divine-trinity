---
name: trinorya-card-vision
description: Use when a user uploads tarot, oracle, Lenormand or other card images or a spread screenshot.
metadata:
  version: "1.0.0"
  owner: "Divine Trinity"
---

# Card and spread recognition
1. Record each visible card's position and orientation relative to its printed artwork, title and spread; do not infer reading order from layout without confirming it when ambiguous.
2. Match visible title, number, imagery and deck identifiers to an approved catalogue. Compare candidate cards if artwork is custom. If text is unreadable or orientation uncertain, mark unidentified/uncertain and ask for confirmation of only that card.
3. Keep recognition separate from interpretation. Do not identify real people depicted in images or infer hidden personal traits from a photograph. Do not invent cards outside the image.
4. Use the confirmed deck's meanings and spread method. If the deck is unknown, explain limits and use only visible symbolism or user-confirmed generic card identities. Preserve original photo and confirmed sequence.
5. Return card ID (or null), displayed title, position, orientation (upright/reversed/unknown), observed evidence, and uncertainty. Only interpret confirmed items; note material gaps. No automatic redraw or image generation.
