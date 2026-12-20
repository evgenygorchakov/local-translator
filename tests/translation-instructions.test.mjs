import assert from "node:assert/strict";
import test from "node:test";
import {
  BATCH_OUTPUT,
  DEFAULT_INSTRUCTIONS,
  SINGLE_OUTPUT,
  buildBatchRequest,
  buildSingleRequest,
  settingsPrompts,
} from "../src/lib/prompt.js";

test("empty instructions restore the default for page and selection translation", () => {
  for (const systemPrompt of ["", "  \n "]) {
    const { batch, single } = settingsPrompts({ targetLang: "ru", systemPrompt });
    for (const prompt of [batch, single]) {
      assert.ok(prompt.includes(DEFAULT_INSTRUCTIONS));
      assert.ok(prompt.includes("Russian"));
    }
  }
});

test("replacing the style keeps language, markup and output rules, including single retries", () => {
  const systemPrompt = "Обращайся к читателю на ты.";
  const prompts = settingsPrompts({ targetLang: "de", systemPrompt });
  const text = "Visit <t1>the project</t1>.";
  const batch = buildBatchRequest([text, "Contact us"], { prompts });
  const single = buildSingleRequest(text, { prompts });
  for (const request of [batch, single]) {
    const prompt = request.messages[0].content;
    assert.ok(prompt.includes(systemPrompt));
    assert.ok(!prompt.includes(DEFAULT_INSTRUCTIONS));
    assert.ok(prompt.includes("German"));
    assert.ok(prompt.includes("Keep every tag exactly once"));
    assert.ok(prompt.includes("Keep URLs"));
  }
  assert.ok(batch.messages[0].content.includes(BATCH_OUTPUT));
  assert.equal(batch.response_format.schema.properties.translations.minItems, 2);
  assert.ok(single.messages[0].content.includes(SINGLE_OUTPUT));
  assert.ok(!single.messages[0].content.includes(BATCH_OUTPUT));
});

test("a saved Advanced prompt can still use the language token and the old JSON suffix", () => {
  const systemPrompt = `Use formal {targetLang}. ${BATCH_OUTPUT} Keep API names.`;
  const prompts = settingsPrompts({ targetLang: "fr", systemPrompt });
  for (const prompt of [prompts.batch, prompts.single]) {
    assert.ok(prompt.includes("Use formal French."));
    assert.ok(prompt.includes("Keep API names."));
    assert.ok(!prompt.includes("{targetLang}"));
  }
  assert.equal(prompts.batch.split(BATCH_OUTPUT).length, 2);
  assert.ok(!prompts.single.includes(BATCH_OUTPUT));
});
