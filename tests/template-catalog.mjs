import assert from "node:assert/strict";
import fs from "node:fs";
import test from "node:test";
import ts from "typescript";
import { createRequire } from "node:module";

const loadModule = createRequire(import.meta.url);

// Load the catalog's pure TypeScript modules without introducing a test runtime.
loadModule.extensions[".ts"] = (module, filename) => {
  const { outputText } = ts.transpileModule(fs.readFileSync(filename, "utf8"), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
    fileName: filename,
  });
  module._compile(outputText, filename);
};

const { giftTemplates, giftTypes, occasions, giftStyles, recipientTypes, recommendTemplates } = loadModule("../app/data/options.ts");
const { getPresentationDefaults } = loadModule("../app/create/personalize/builder-config.ts");
const { publishGiftInputSchema } = loadModule("../lib/gifts/schema.ts");

test("catalog offers six distinct publishable designs per format", () => {
  assert.equal(giftTemplates.length, 36);
  assert.equal(new Set(giftTemplates.map((item) => item.id)).size, 36);
  for (const format of giftTypes) {
    const templates = giftTemplates.filter((item) => item.giftType === format.name);
    assert.equal(templates.length, 6, format.name);
    const looks = templates.map((item) => JSON.stringify([item.theme, getPresentationDefaults({ ...item, style: item.styles[0] })]));
    assert.equal(new Set(looks).size, 6, `${format.name} repeats a complete look`);
  }
  for (const template of giftTemplates) {
    for (const [values, options] of [[template.occasions, occasions], [template.styles, giftStyles], [template.recipients, recipientTypes]]) {
      assert.ok(values.every((value) => options.some((option) => option.name === value)), template.id);
    }
    const starter = template.starter;
    const result = publishGiftInputSchema.safeParse({
      occasion: template.occasions[0], giftType: template.giftType,
      recipientName: "Alex", senderName: "Sam", theme: template.theme.toLowerCase(),
      message: starter?.message ?? "A message for you.",
      builderData: { finalMessage: starter?.finalMessage ?? "With love.", signature: starter?.signature ?? "Always,",
        details: starter?.details ?? {}, presentation: getPresentationDefaults({ ...template, style: template.styles[0] }) },
    });
    assert.ok(result.success, `${template.id}: ${result.error?.message}`);
    for (const [key, value] of Object.entries(starter?.details ?? {})) {
      const limit = key === "headline" ? 54 : key.startsWith("surprise") ? 48 : /^(memory|wish)/.test(key) && key !== "wishOrder" ? 72 : 240;
      assert.ok(value.length <= limit, `${template.id}: ${key} exceeds editor limit`);
    }
  }
});

test("Christmas recommendations include a matching seasonal choice for every format", () => {
  for (const format of giftTypes) {
    const ranked = recommendTemplates({ occasion: "Christmas", giftType: format.name });
    assert.equal(ranked.length, 6);
    assert.ok(ranked[0].occasions.includes("Christmas"), format.name);
    assert.ok(ranked.some((item) => item.presentation?.effect === "snow"), format.name);
  }
});

test("legacy presets keep their defaults; explicit seasonal settings survive style preferences", () => {
  const legacy = giftTemplates.find((item) => item.id === "letter-minimal");
  assert.deepEqual(getPresentationDefaults({ ...legacy, style: legacy.styles[0] }), {
    typography: "clean", background: "paper", layout: "editorial", decoration: "minimal", effect: "fade",
  });
  const winter = giftTemplates.find((item) => item.id === "letter-winter");
  assert.equal(getPresentationDefaults(winter, "Fun").effect, "snow");
});

test("format-specific starters use supported interaction modes", () => {
  for (const template of giftTemplates.filter((item) => item.starter)) {
    const details = template.starter.details ?? {};
    if (template.giftType === "Virtual Flowers") {
      assert.ok(["Peonies", "Tulips", "Daisies", "Wildflowers"].includes(details.flower));
      assert.ok(["Soft", "Classic", "Wild"].includes(details.flowerStyle));
    }
    if (template.giftType === "Memory Album") assert.ok(["Gallery", "Slideshow", "Timeline"].includes(details.albumMode));
    if (template.giftType === "Wish Jar") assert.ok(["Ordered", "Random"].includes(details.wishOrder));
  }
});
