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

const { publishGiftInputSchema } = loadModule("../lib/gifts/schema.ts");

const { addPiece, pack, unpack, starters, maxPieces } = loadModule("../app/christmas/arrangement.ts");
const { fromPublished, toInput, readStandalone, standalonePath } = loadModule("../app/christmas/delivery.ts");
const QRCode = loadModule("qrcode");

test("sharing exposes only the recipient name and public link", () => {
  const { shareEntry } = loadModule("../app/christmas/delivery.ts");
  const saved = { gift: { publicId: "winter12345" }, managementToken: "private" };
  assert.deepEqual(shareEntry({ recipient: "Sam" }, saved, "https://example.org"), {
    recipientName: "Sam", shareUrl: "https://example.org/g/winter12345",
  });
});

test("custom stems and petals keep positions and order within the storage limit", () => {
  const items = [...starters[0].items, { type: 6, x: 8, y: 83 }, { type: 7, x: 91, y: 9 }];
  while (items.length < maxPieces) items.push(addPiece(items, items.length % 8).at(-1));
  assert.ok(pack(items).length <= 240);
  assert.deepEqual(unpack(pack(items)), items);
  for (const malformed of ["", "a", "99090", pack(items)+"12222"]) assert.deepEqual(unpack(malformed), []);
});

test("all Christmas gifts survive publication, standalone links and QR generation", async () => {
  for (const [kind, details] of [
    ["bouquet", { arrangement: pack(addPiece(starters[1].items, 7)) }],
    ["jar", { wishTwo: "Peace", wishThree: "Happiness" }],
    ["tree", { ornaments: "301" }],
    ["tree", { ornaments: "213", wishTwo: "Peace", wishThree: "Joy" }],
    ["letter", { seal: "Pine" }],
  ]) {
    const gift = { recipient: "Zoë", sender: "José", kind, message: "圣诞快乐! 🎄\nWith love", details };
    const stored = publishGiftInputSchema.parse(toInput(gift));
    assert.equal(stored.occasion, "Christmas");
    assert.deepEqual(fromPublished(stored), { ...gift, details: { ...details, edition: "christmas-1" } });
    const link = new URL(standalonePath(gift), "https://example.org");
    assert.deepEqual(readStandalone(link.hash), gift);
    const png = await QRCode.toDataURL(link.href, { width: 900, margin: 4 });
    assert.ok(png.startsWith("data:image/png;base64,"));
    assert.equal(fromPublished({ ...stored, occasion: "Birthday" }), null);
  }
});

test("invalid links and incomplete gifts fail gracefully", () => {
  assert.equal(readStandalone("#broken"), null);
  assert.equal(readStandalone("#" + btoa(JSON.stringify({kind:"jar", recipient:"A", sender:"B", message:"C", details:{}}))), null);
  assert.equal(readStandalone("#" + btoa(JSON.stringify({kind:"bouquet", recipient:"A", sender:"B", message:"C", details:{arrangement:12345}}))), null);
});

test("tree positions persist for saved gifts, standalone gifts and QR codes", async () => {
  const { freeSpot, treePosition, startingTree, treeLimit, readTree } = loadModule("../app/christmas/tree-layout.ts");
  const layout = [...startingTree];
  layout[0] = treePosition(2, 53, 48);
  while (layout.length < treeLimit) layout.push(freeSpot(layout, layout.length % 9));
  assert.equal(unpack(pack(layout)).length,0, "tree-only decorations cannot be used as bouquet stems");
  const treeLayout = pack(layout);
  const gift = { kind:"tree", recipient:"Jo", sender:"Sam", message:"Cheers", details:{ ornaments:"212", treeLayout } };
  const stored = fromPublished(publishGiftInputSchema.parse(toInput(gift)));
  assert.deepEqual(readTree(stored.details.treeLayout),layout);
  const url = new URL(standalonePath(gift),"https://example.org");
  assert.deepEqual(readTree(readStandalone(url.hash).details.treeLayout),layout);
  assert.ok((await QRCode.toDataURL(url.href)).startsWith("data:image/png"));
  for (const value of ["","09999",treeLayout+"00000","69999"+treeLayout.slice(5)]) assert.equal(readTree(value),null);
});

test("adding a wish leaves manually placed decorations in place", () => {
  const { startingTree, reserveWishes } = loadModule("../app/christmas/tree-layout.ts");
  const bow = {type:4,x:34,y:61};
  const items = reserveWishes([...startingTree,bow],1);
  assert.deepEqual(items.at(-1),bow);
  assert.deepEqual(items[0],startingTree[0]);
  assert.ok(Math.hypot(items[1].x-bow.x,items[1].y-bow.y)>=15);
});

const { attachPhoto } = loadModule("../app/christmas/photo-upload.ts");

test("photo uploads use the saved gift's media endpoint and retry without duplicating photos", async t => {
  const saved = { gift: { publicId: "winter12345" }, managementToken: "test-only" };
  const file = new File(["photo"], "gift.jpg", { type: "image/jpeg" });
  let uploaded = false;
  const requests = [];
  t.mock.method(globalThis, "fetch", async (path, options) => {
    assert.equal(path, "/api/gifts/winter12345/media");
    assert.equal(options.headers["x-management-token"], saved.managementToken);
    requests.push(options.method ?? "GET");
    if (!options.method) return Response.json({ media: uploaded ? [{ mediaType: "image" }] : [] });
    assert.equal(options.body.get("mediaType"), "image");
    assert.equal(options.body.get("file").name, file.name);
    if (requests.length === 1) return Response.json({ error: { message: "Try again" } }, { status: 503 });
    uploaded = true;
    return Response.json({}, { status: 201 });
  });
  await assert.rejects(attachPhoto(saved, file, false), /Try again/);
  await attachPhoto(saved, file, true);
  await attachPhoto(saved, file, true);
  assert.deepEqual(requests, ["POST", "GET", "POST", "GET"]);
});

test("photo ornament leaves placed decorations intact and clears visible wishes", () => {
  const { startingTree, photoSpot, treePosition } = loadModule("../app/christmas/tree-layout.ts");
  const items = structuredClone(startingTree);
  for (const count of [1, 2, 3]) {
    const { x, y } = photoSpot(items, count);
    assert.deepEqual(treePosition(0, x, y), { type: 0, x, y });
    for (const wish of items.slice(0, count)) {
      assert.ok(Math.hypot(wish.x - x, wish.y - y) >= 20);
    }
  }
  assert.deepEqual(items, startingTree);
});

const { framePosition, panPhoto, readPhotoLayout, centered } = loadModule("../app/christmas/photo-layout.ts");

test("frame positions and crops persist through publication for both movable photos", () => {
  const layout = { position: { x: 52, y: 36 }, crop: { x: 11, y: 78, zoom: 2.35 } };
  for (const kind of ["tree", "bouquet"]) {
    const details = kind === "tree" ? { ornaments: "012" } : { arrangement: pack(starters[0].items) };
    const gift = { kind, recipient: "Sam", sender: "Jo", message: "Joy", details: { ...details, photoLayout: JSON.stringify(layout) } };
    const published = fromPublished(publishGiftInputSchema.parse(toInput(gift)));
    assert.deepEqual(readPhotoLayout(published.details.photoLayout, kind === "tree"), layout);
  }
});

test("photo movement stays inside each board and pan respects the scaled image bounds", () => {
  assert.deepEqual(framePosition({ x: -3, y: 119 }, true), { x: 12, y: 88 });
  assert.deepEqual(framePosition({ x: 123, y: 0 }, false), { x: 80, y: 22 });
  assert.deepEqual(panPhoto(centered, 30, 30, 100, 2), { x: 20, y: 50, zoom: 1 });
  assert.deepEqual(panPhoto(centered, 30, -30, 100, 0.5), { x: 50, y: 80, zoom: 1 });
  assert.deepEqual(panPhoto({ ...centered, zoom: 2 }, -200, 200, 120, 1), { x: 100, y: 0, zoom: 2 });
  for (const value of [undefined, "bad", '{"crop":null}', '{"crop":{"x":"5","y":3,"zoom":2}}']) {
    assert.deepEqual(readPhotoLayout(value, true), { crop: centered });
  }
});

test("browser photo preparation keeps the crop ratio and fits the multipart upload budget", async t => {
  const { preparePhoto } = loadModule("../lib/gifts/prepare-photo.ts");
  const { imageUploadLimitBytes } = loadModule("../lib/gifts/media-config.ts");
  const { default: sharp } = await import("sharp");
  const { randomBytes } = await import("node:crypto");
  const raw = { width: 2048, height: 1536, channels: 4 };
  const png = await sharp(randomBytes(raw.width * raw.height * 4), { raw }).png().toBuffer();
  const source = new File([png], "test.png", { type: "image/png" });
  assert.ok(source.size > 8 * 1024 * 1024);
  const previous = { Image: globalThis.Image, document: globalThis.document };
  t.after(() => {
    for (const [key, value] of Object.entries(previous)) {
      if (value === undefined) delete globalThis[key];
      else globalThis[key] = value;
    }
  });

  // Stand in for browser decoding and Canvas encoding with real image bytes.
  let fallback = false;
  let encodes = 0;
  globalThis.Image = class {
    async decode() {
      this.bytes = Buffer.from(await (await fetch(this.src)).arrayBuffer());
      const meta = await sharp(this.bytes).metadata();
      this.naturalWidth = meta.width;
      this.naturalHeight = meta.height;
    }
  };
  globalThis.document = { createElement: () => ({
    getContext() { return { drawImage: image => { this.image = image; } }; },
    toBlob(done, type, quality) {
      encodes++;
      const resized = sharp(this.image.bytes).resize(this.width, this.height);
      const result = fallback ? resized.png() : resized.webp({ quality: Math.round(100 * quality) });
      result.toBuffer().then(bytes => done(new Blob([bytes], { type: fallback ? "image/png" : type })), () => done(null));
    },
  }) };
  for (fallback of [false, true]) {
    encodes = 0;
    const output = await preparePhoto(source);
    const meta = await sharp(Buffer.from(await output.arrayBuffer())).metadata();
    assert.equal(meta.format, fallback ? "png" : "webp");
    assert.equal(meta.hasAlpha, true);
    assert.ok(Math.abs(meta.width / meta.height - 4 / 3) < 0.002);
    assert.ok(meta.width <= 1800);
    if (fallback) assert.ok(encodes > 1);
    assert.ok(output.size <= imageUploadLimitBytes);
    const body = new FormData();
    body.append("file", output);
    body.append("mediaType", "image");
    assert.ok((await new Response(body).arrayBuffer()).byteLength < 4_500_000);
  }
  const tiny = new File([await sharp(png).resize(100).jpeg().toBuffer()], "tiny.jpg", { type: "image/jpeg" });
  assert.equal(await preparePhoto(tiny), tiny);
  await assert.rejects(preparePhoto(new File(["bad"], "broken.png", { type: "image/png" })), /prepare/);
});

test("handmade flowers, transforms and charms fit a full bouquet and round-trip", () => {
  const { finishes, readBouquet } = loadModule("../app/christmas/arrangement.ts");
  const items = Array.from({length:maxPieces}, (_,i)=>i%2
    ? {type:4,x:25,y:45,charm:4}
    : {type:0,x:50,y:51,petals:i===0?"000000":i===2?"333333":"012321",center:i%3,turn:11,size:2,front:true});
  const details = {arrangement:pack(items),finish:finishes(items),lastPetal:"1"};
  const gift = {kind:"bouquet",recipient:"Sam",sender:"Lee",message:"Merry Christmas!",details};
  const saved = fromPublished(publishGiftInputSchema.parse(toInput(gift)));
  assert.deepEqual(readBouquet(saved.details.arrangement,saved.details.finish),items);
  assert.deepEqual(readBouquet(details.arrangement,"broken"),unpack(details.arrangement));
  assert.deepEqual(readBouquet(details.arrangement),unpack(details.arrangement));
});

test("wish topics, embroidered initials, snow and drawn lights survive sharing", () => {
  const { newCraft,readCraft,readLights } = loadModule("../app/christmas/craft.ts");
  const { startingTree } = loadModule("../app/christmas/tree-layout.ts");
  const craft = newCraft();
  craft.patches[2] = { topic:4,tint:2,initials:"SJ" };
  craft.lights = "50404065".repeat(24);
  craft.snow = true;
  const details = {ornaments:"012",treeLayout:pack(startingTree),patches:JSON.stringify(craft.patches),
    snow:"1",lights:craft.lights,wishTwo:"Thank you",wishThree:"Home"};
  const gift = {kind:"tree",recipient:"Sam",sender:"Lee",message:"Merry Christmas!",details};
  const saved = fromPublished(publishGiftInputSchema.parse(toInput(gift)));
  assert.deepEqual(readCraft(saved.details),craft);
  assert.deepEqual(readCraft(readStandalone(new URL(standalonePath(gift),"https://example.org").hash).details),craft);
  assert.equal(readLights(craft.lights).length,48);
  assert.deepEqual(readLights("invalid"),[]);
  assert.equal(readCraft({patches:"[1,2,3]"}),undefined);
  assert.equal(readCraft({}),undefined);
});

const { freshLetter, letterDetails, readLetter, addSticker, stickerLimit, marginSpot } = loadModule("../app/christmas/stationery.ts");

test("letter stationery, P.S. and Polaroid survive publishing and standalone delivery", () => {
  const style = freshLetter();
  style.paper = 3;
  style.script = 1;
  style.ps = "I saved a cookie for you. 💌";
  style.caption = "A very snowy Christmas";
  style.photo = {x:15,y:80,angle:8,clip:true};
  for (let i=0;i<12;i++) style.stickers=addSticker(style.stickers,i%9);
  assert.equal(style.stickers.length,stickerLimit);
  const gift = {kind:"letter",recipient:"Sam",sender:"Lee",message:"Merry Christmas!",
    details:{seal:"Pine",...letterDetails(style,true)}};
  const stored = fromPublished(publishGiftInputSchema.parse(toInput(gift)));
  assert.deepEqual(readLetter(stored.details),style);
  const link = new URL(standalonePath(gift),"https://example.org");
  assert.deepEqual(readLetter(readStandalone(link.hash).details),style);
  assert.equal(letterDetails(style,false).caption,"");
  assert.equal(letterDetails(style,false).print,"");
});

test("letter stickers stay near edges and malformed positions have safe defaults", () => {
  for(const [x,y] of [[-100,60],[35,50],[200,20],[50,150]]){
    const p=marginSpot(x,y);
    assert.ok([8,92].includes(p.x)||[8,92].includes(p.y));
    assert.ok(p.x>=8 && p.x<=92 && p.y>=8 && p.y<=92);
  }
  const style=readLetter({stickers:"9,19,23;bad",paper:"88",script:"-4",print:"invalid"});
  assert.deepEqual(style.stickers,[]);
  assert.deepEqual(style.photo,freshLetter().photo);
  assert.equal(style.paper,0);
  assert.equal(style.script,0);
});
