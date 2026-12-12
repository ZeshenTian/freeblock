# Day 11 · Soul Studio

[Open Soul Studio](https://zeshentian.github.io/freeblock/?mode=studio&soul=1&lang=en) · [Example card](day11.json)

1. Choose A-Yin. Drag to rotate, switch cameras and change the light. Scroll down Persona for five traits. Try Lin, Yan or He, or start blank. This release uses four fixed looks.
2. In Test Chat, type “When does the old shop turn off its neon?” Inspect the final messages for the 9 pm fact and private memory. New chat clears this character’s conversation. Ask about the weather and check that the neon fact stays out.
3. Enter town and wave with Q. Watch the first completed action, then edit only curiosity from 96 to 0 and try seed 42 again. Walk with WASD or switch back to Follow. Replay starts a fresh simulation. Traffic and occupied objects can change the outcome.
4. Drafts autosave in this browser. Import creates a copy from CC V2/V3 JSON, Foundry drafts or legacy cards up to 1 MiB. Missing traits default to 50. Share card includes the profile, knowledge, prompts and custom extensions. Review these before sharing. Private backup also includes memory and the current conversation in plain text.
5. Pages offers a prompt preview. To send messages, use Node 22.13+, run `npm ci` and start with `OLLAMA_MODEL=qwen2.5:0.5b npm run dev` after installing that model locally in Ollama. Add `?mode=studio&soul=1&lang=en` to the local URL. Send passes the displayed context to the configured model. Street actions use local rules and navigation.
