# Planunderlag

Lägg planfiler här (`.md`, `.txt`, `.html`, `.json` eller `.csv`) så kan du välja dem som underlag när du ger Freebuff ett uppdrag. Research & Knowledge citerar då filnamn och radnummer.

- Filerna läses bara lokalt av portalens server och följer inte med i git (se `admin/.gitignore`).
- Finns ingen planfil, eller nämner den inte ämnet, visar portalen **”Källa behöver bifogas”** i stället för att hitta på en källa.
- Fler mappar kan läggas till med miljövariabeln `PLAN_DIRS` (sökvägar separerade med `:`).
