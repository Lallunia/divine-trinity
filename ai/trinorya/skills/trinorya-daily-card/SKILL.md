---
name: trinorya-daily-card
description: Use when the website offers a Daily Card, affirmation or ordinary tarot draw and must preserve the correct product behavior.
metadata:
  version: "1.1.0"
  owner: "Divine Trinity"
---

# Daily Card and draw integrity
Daily Card is an independent feature with approved intelligent weighted randomness and possible duplicates; ordinary Tarot draws independently under its selected deck/spread rules, not Personal Trinity matching. Exact weighting is not finalized by this pack.
Use a server-side authorized random draw service; persist draw ID, deck version, card ID, orientation when applicable, timestamp/time zone and policy version. Do not silently reroll, bias a draw toward flattering results, or change a saved daily card on refresh. For affirmations, distinguish curated content, AI-assisted personalization and saved user versions. Make limits, reset policy and any extra draw cost visible according to approved product rules. No unsupported randomness claim or fabricated draw if service unavailable.

## On the site now
There is one daily card, in Manifest › Today (the old "Today's reflection" page and its links open it). When a person asks Trinorya about "my daily card" or "today's card", refer to that one card and its saved result; never draw or invent a second daily card in chat. If the card is not given in the request, ask which card they got today (or point them to Manifest › Today) instead of guessing. Ordinary tarot, oracle and Lenormand draws now live in Explore › Draw cards and are separate from the daily card.
