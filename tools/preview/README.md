# Divine Trinity journey preview

Open the [preview on this Mac](http://127.0.0.1:8794/). To try signup, choose “Who I am” on Home and reveal a card. Create a preview account with an address such as visitor@example.test. Open the confirmation message in the [local preview inbox](http://127.0.0.1:55236/) in the same browser. Preview accounts and balances belong to this isolated installation.

## Restart

From the preview checkout on this Mac, run the following command.

~~~sh
python3 tools/preview/start.py
~~~

The runner starts PostgreSQL 17, Supabase Auth, PostgREST, Mailpit and the website on loopback. Private database credentials and database files stay under your user Library in Application Support/DivineTrinityJourney. Mail is captured locally. The saved OpenAI agent is real and each confirmed AI turn uses the OpenAI project’s API allowance. The app reads OPENAI_API_KEY from the server environment or the existing sibling trinorya/.env.local. Keep the key out of the web directory.

On a new Apple Silicon Mac with Homebrew, first run sh tools/preview/install-macos.sh and make Node 24 available on PATH. The preview runner serves its own local Supabase configuration. Use the runner for isolated sign-up and wallet tests. Serving the release checkout directly uses the website’s configured Supabase project.

## Rerun the whole browser journey

The end-to-end test creates a fresh synthetic account, delivers and follows a real confirmation email in Mailpit, grants the daily credits, runs two paid OpenAI turns, and signs in again in a separate browser. It expects two one-credit charges in the preview wallet.

~~~sh
npm install --prefix /tmp/dt-journey-e2e playwright-core
NODE_PATH=/tmp/dt-journey-e2e/node_modules node tools/preview/tests/visitor.cjs
~~~

The default browser is Google Chrome in Applications. Set CHROME_PATH to a different Chromium executable if needed. The calculation, reading, identity and recovery checks can also run without an OpenAI turn.

~~~sh
node tools/check-identity.mjs
node --test tools/preview/tests/*.test.*
~~~

The SQL regression scripts in tests run inside rolled-back transactions on the local preview database. They cover daily credits and expiry, included standard Tarot sessions and clarifications, refunds, repeated requests, read-only history, and ownership boundaries. Private device drafts belong to the browser and account that created them. Confirmed Trinorya reading turns and original identity assignments are also stored in the account database.

## Birthplace and Personal Trinity checks

Open [My Cosmic Profile](http://127.0.0.1:8794/#view/universe/pProfile) and choose **Edit birth details**. Enter a city and country, then choose the matching place. An unlisted place can be saved as text. It carries no coordinates or time zone. Editing a guest's birth details preserves the original card and its assignment explanation.

The following checks run without sending an OpenAI request or spending reading credits. The browser checks use the same local Chrome setup as the journey test.

```sh
node --test tools/preview/tests/birth-place-chart.cjs
node tools/check-identity.mjs
NODE_PATH=/tmp/dt-journey-e2e/node_modules node tools/preview/tests/birth-place-mobile.cjs
NODE_PATH=/tmp/dt-journey-e2e/node_modules node tools/preview/tests/personal-affirmations.cjs
```

To check the 78-card matcher, replay the role-by-role examples below and run the visitor comparison. The visitor test uses an isolated preview account and local confirmation email. It exercises optional goals, the private reflection, a previously assigned Lovers card, a Temperance comparison, and the original guest card after signup.

```sh
node tools/preview/tests/personal-trinity-reachability.cjs
NODE_PATH=/tmp/dt-journey-e2e/node_modules node tools/preview/tests/personal-trinity-visitor.cjs
```

The [match report](PERSONAL_TRINITY_MATCH_TEST.md) gives the fictional birth record for every card in every role, the limits of the test, and the commands to reproduce the full survey.
