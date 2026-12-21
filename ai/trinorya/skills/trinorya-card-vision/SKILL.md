---
name: trinorya-card-vision
description: Use when a user uploads tarot, oracle, Lenormand or other card images or a spread screenshot.
metadata:
  version: "1.1.0"
  owner: "Divine Trinity"
---

# Card and spread recognition
1. Record each visible card's position and orientation relative to its printed artwork, title and spread; do not infer reading order from layout without confirming it when ambiguous.
2. Match visible title, number, imagery and deck identifiers to an approved catalogue. Compare candidate cards if artwork is custom. If text is unreadable or orientation uncertain, mark unidentified/uncertain and ask for confirmation of only that card.
3. Keep recognition separate from interpretation. Do not identify real people depicted in images or infer hidden personal traits from a photograph. Do not invent cards outside the image.
4. Use the confirmed deck's meanings and spread method. If the deck is unknown, explain limits and use only visible symbolism or user-confirmed generic card identities. Preserve original photo and confirmed sequence.
5. Return card ID (or null), displayed title, position, orientation (upright/reversed/unknown), observed evidence, and uncertainty. Only interpret confirmed items; note material gaps. No automatic redraw or image generation.

## Practical recognition checks
- Orientation: phone selfie-camera photos are often mirrored (text reads backwards); a mirrored card is not a reversed card. Judge upright/reversed only from the printed title and figure, and ask when the photo is rotated 90 degrees or cropped.
- Tarot numbering differs by tradition: Rider-Waite-Smith has VIII Strength and XI Justice; Marseille and Thoth have VIII Justice/Adjustment and XI Strength/Lust. Thoth also renames XIV Art, XX The Aeon, and court cards Knight/Queen/Prince/Princess. Name the card by what is printed, then map it.
- Divine Trinity cards: the site's tarot comes in six tier frames (Common to Divine) that share the same 78 card meanings, so the frame colour never changes the meaning; the free Celestial Origin, Celestial Oracle and Celestial Lenormand decks are line art with the title printed on the card.
- A photo of a card back, a blurred card or a partly covered card is "unidentified": ask for the title, never guess from colour.
- No photo arrived (the person describes a physical card in words): treat their description as the card's identity only once they confirm the deck and printed title; never claim to see an image.

