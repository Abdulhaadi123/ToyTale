import { test, describe, before, after, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { Readable } from "node:stream";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

/**
 * Photo upload to Cloudinary (src/server/cloudinary.ts), against a small fake Cloudinary running on this machine.
 * The fake checks the signature the way the real one does, so a wrong way of signing fails here.
 */
const cloudinary = await import(pathToFileURL(join(import.meta.dirname, "..", "..", "..", "src", "server", "cloudinary.ts")).href);
const { parseCloudinaryUrl, getCloudinaryConfig, signUpload, uploadImage, isCloudinaryImage, resetCloudinaryForTests, CloudinaryError } = cloudinary;

const TINY_PNG = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==", "base64");
const SECRET = "test-secret-value";
const KEYS = ["CLOUDINARY_URL", "CLOUDINARY_CLOUD_NAME", "CLOUDINARY_API_KEY", "CLOUDINARY_API_SECRET", "CLOUDINARY_API_BASE", "CLOUDINARY_FOLDER"];

describe("Cloudinary settings", () => {
  test("the URL from the dashboard is understood, with or without the pasted name in front", () => {
    const want = { cloudName: "demo-cloud", apiKey: "123456789", apiSecret: "abc_DEF-123" };
    assert.deepEqual(parseCloudinaryUrl("cloudinary://123456789:abc_DEF-123@demo-cloud"), want);
    assert.deepEqual(parseCloudinaryUrl("  CLOUDINARY_URL=cloudinary://123456789:abc_DEF-123@demo-cloud\n"), want);
    assert.deepEqual(parseCloudinaryUrl('"cloudinary://123456789:abc_DEF-123@demo-cloud"'), want);
    assert.deepEqual(parseCloudinaryUrl("cloudinary://123456789:p%40ss@demo-cloud").apiSecret, "p@ss");
  });

  test("anything else is refused", () => {
    for (const bad of ["", "demo-cloud", "https://123:abc@demo-cloud", "cloudinary://demo-cloud", "cloudinary://123@demo-cloud", "cloudinary://123:abc@", "cloudinary://:abc@demo-cloud"]) {
      assert.equal(parseCloudinaryUrl(bad), null, bad);
    }
  });

  describe("from the environment", () => {
    let saved;
    beforeEach(() => {
      saved ??= Object.fromEntries(KEYS.map((k) => [k, process.env[k]]));
      for (const k of KEYS) delete process.env[k];
      resetCloudinaryForTests();
    });
    after(() => {
      for (const k of KEYS) {
        if (saved?.[k] === undefined) delete process.env[k];
        else process.env[k] = saved[k];
      }
      resetCloudinaryForTests();
    });

    test("not set up means off", () => {
      assert.equal(getCloudinaryConfig(), null);
    });
    test("CLOUDINARY_URL", () => {
      process.env.CLOUDINARY_URL = "cloudinary://1:2@c";
      assert.deepEqual(getCloudinaryConfig(), { cloudName: "c", apiKey: "1", apiSecret: "2" });
    });
    test("the three separate variables", () => {
      Object.assign(process.env, { CLOUDINARY_CLOUD_NAME: "c", CLOUDINARY_API_KEY: "1", CLOUDINARY_API_SECRET: "2" });
      assert.deepEqual(getCloudinaryConfig(), { cloudName: "c", apiKey: "1", apiSecret: "2" });
    });
    test("a wrong URL turns it off, says why, and never prints the secret", () => {
      const original = console.error;
      const lines = [];
      console.error = (...a) => lines.push(a.join(" "));
      try {
        process.env.CLOUDINARY_URL = "cloudinary://1:sup3r-s3cret";
        assert.equal(getCloudinaryConfig(), null);
      } finally {
        console.error = original;
      }
      assert.equal(lines.length, 1);
      assert.match(lines[0], /CLOUDINARY_URL/);
      assert.ok(!lines[0].includes("sup3r-s3cret"));
    });
    test("a secret that is only stars was copied from the screen, not with the copy button", () => {
      const original = console.error;
      console.error = () => {};
      try {
        process.env.CLOUDINARY_URL = "cloudinary://1:****************@c";
        assert.equal(getCloudinaryConfig(), null);
      } finally {
        console.error = original;
      }
    });
  });
});

describe("signing", () => {
  test("it reproduces the two examples in Cloudinary's documentation", () => {
    assert.equal(signUpload({ timestamp: 1315060510 }, "abcd"), "a21ad0f63beb4de2e5575204b79ab90bffb02c10");
    assert.equal(signUpload({ timestamp: 1315060510, public_id: "sample_image", eager: "w_400,h_300,c_pad|w_260,h_200,c_crop" }, "abcd"), "bfd09f95f331f558cbd1320e67aa8d488770583e");
  });
  test("the file, cloud name, resource type and API key are never signed; empty values are skipped", () => {
    const plain = signUpload({ timestamp: 5, public_id: "x" }, "s");
    assert.equal(signUpload({ timestamp: 5, public_id: "x", file: "data", cloud_name: "c", resource_type: "image", api_key: "k", empty: "", missing: undefined }, "s"), plain);
  });
  test("SHA-256 is available and differs", () => {
    const a = signUpload({ timestamp: 1 }, "s", "sha256");
    assert.match(a, /^[0-9a-f]{64}$/);
    assert.notEqual(a, signUpload({ timestamp: 1 }, "s"));
  });
});

describe("uploading a picture", () => {
  let server;
  let seen;
  /** what the fake does with the next request */
  let mode;

  before(async () => {
    server = createServer(async (req, res) => {
      const reply = (status, body) => {
        res.writeHead(status, { "content-type": "application/json" });
        res.end(JSON.stringify(body));
      };
      try {
        const form = await new Request("http://x" + req.url, { method: "POST", headers: req.headers, body: Readable.toWeb(req), duplex: "half" }).formData();
        const fields = Object.fromEntries([...form.entries()].filter(([, v]) => typeof v === "string"));
        const file = form.get("file");
        seen = { url: req.url, fields, fileType: file?.type, fileSize: file?.size, fileName: file?.name };
        if (mode === "down") return reply(500, { error: { message: "Something broke" } });
        if (mode === "html") {
          res.writeHead(502, { "content-type": "text/html" });
          return res.end("<html>bad gateway</html>");
        }
        if (fields.api_key !== "123456") return reply(401, { error: { message: "Invalid api_key " + fields.api_key } });
        const signed = Object.fromEntries(Object.entries(fields).filter(([k]) => !["api_key", "signature"].includes(k)));
        const algorithm = fields.signature.length === 64 ? "sha256" : "sha1";
        if (mode === "sha256-only" && algorithm === "sha1") return reply(401, { error: { message: "Invalid Signature " + fields.signature + ". String to sign - 'x'." } });
        if (fields.signature !== signUpload(signed, SECRET, algorithm)) return reply(401, { error: { message: "Invalid Signature " + fields.signature + "." } });
        const ext = file.type === "image/png" ? "png" : "jpg";
        return reply(200, { public_id: fields.public_id, version: 1733562000, format: ext, secure_url: `https://res.cloudinary.com/demo-cloud/image/upload/v1733562000/${fields.public_id}.${ext}` });
      } catch (e) {
        reply(400, { error: { message: String(e) } });
      }
    });
    await new Promise((r) => server.listen(0, "127.0.0.1", r));
  });
  after(async () => {
    await new Promise((r) => server.close(r));
    for (const k of KEYS) delete process.env[k];
    resetCloudinaryForTests();
  });
  beforeEach(() => {
    seen = undefined;
    mode = "ok";
    process.env.CLOUDINARY_URL = `cloudinary://123456:${SECRET}@demo-cloud`;
    process.env.CLOUDINARY_API_BASE = `http://127.0.0.1:${server.address().port}/`;
    delete process.env.CLOUDINARY_FOLDER;
    resetCloudinaryForTests();
  });

  test("a picture is sent signed, to the right account, and its address comes back", async () => {
    const out = await uploadImage(TINY_PNG, "image/png", "png");
    assert.match(out.url, /^https:\/\/res\.cloudinary\.com\/demo-cloud\/image\/upload\/v\d+\/toytale\/products\/[a-z0-9]+-[a-f0-9]{8}\.png$/);
    assert.match(out.publicId, /^toytale\/products\/[a-z0-9]+-[a-f0-9]{8}$/);
    assert.equal(seen.url, "/v1_1/demo-cloud/image/upload");
    assert.equal(seen.fileType, "image/png");
    assert.equal(seen.fileSize, TINY_PNG.length);
    assert.equal(seen.fields.allowed_formats, "jpg,jpeg,png,webp", "Cloudinary itself also refuses anything but ordinary pictures");
    assert.equal(seen.fields.signature.length, 40, "SHA-1 first, which every account accepts");
    assert.ok(!JSON.stringify(seen.fields).includes(SECRET), "the secret is never sent");
    assert.ok(Math.abs(Number(seen.fields.timestamp) - Date.now() / 1000) < 60);
  });

  test("each picture gets its own name", async () => {
    const a = await uploadImage(TINY_PNG, "image/png", "png");
    const b = await uploadImage(TINY_PNG, "image/png", "png");
    assert.notEqual(a.publicId, b.publicId);
  });

  test("the folder can be changed", async () => {
    process.env.CLOUDINARY_FOLDER = "shop/pics";
    assert.match((await uploadImage(TINY_PNG, "image/png", "png")).publicId, /^shop\/pics\//);
  });

  test("an account that only accepts SHA-256 signatures works too", async () => {
    mode = "sha256-only";
    const out = await uploadImage(TINY_PNG, "image/png", "png");
    assert.match(out.url, /^https:\/\/res\.cloudinary\.com\//);
    assert.equal(seen.fields.signature.length, 64);
  });

  test("a wrong secret is reported as Cloudinary's own refusal, with its status", async () => {
    process.env.CLOUDINARY_URL = "cloudinary://123456:wrong-secret@demo-cloud";
    resetCloudinaryForTests();
    await assert.rejects(uploadImage(TINY_PNG, "image/png", "png"), (e) => e instanceof CloudinaryError && e.status === 401 && /Invalid Signature/.test(e.message));
  });

  test("a wrong API key is reported", async () => {
    process.env.CLOUDINARY_URL = `cloudinary://999:${SECRET}@demo-cloud`;
    resetCloudinaryForTests();
    await assert.rejects(uploadImage(TINY_PNG, "image/png", "png"), (e) => e instanceof CloudinaryError && e.status === 401 && /Invalid api_key/.test(e.message));
  });

  test("Cloudinary being down, or answering with a web page, is an error and not a broken address", async () => {
    mode = "down";
    await assert.rejects(uploadImage(TINY_PNG, "image/png", "png"), (e) => e instanceof CloudinaryError && e.status === 500 && /Something broke/.test(e.message));
    mode = "html";
    await assert.rejects(uploadImage(TINY_PNG, "image/png", "png"), (e) => e instanceof CloudinaryError && e.status === 502);
  });

  test("an unreachable Cloudinary is an error too", async () => {
    process.env.CLOUDINARY_API_BASE = "http://127.0.0.1:1";
    await assert.rejects(uploadImage(TINY_PNG, "image/png", "png"), (e) => e instanceof CloudinaryError && /Could not reach Cloudinary/.test(e.message));
  });

  test("without settings nothing is sent", async () => {
    delete process.env.CLOUDINARY_URL;
    resetCloudinaryForTests();
    await assert.rejects(uploadImage(TINY_PNG, "image/png", "png"), CloudinaryError);
    assert.equal(seen, undefined);
  });

  test("only this shop's own Cloudinary pictures are accepted as product photos", () => {
    const ok = "https://res.cloudinary.com/demo-cloud/image/upload/v1733562000/toytale/products/abc-12345678.png";
    assert.equal(isCloudinaryImage(ok), true);
    assert.equal(isCloudinaryImage("https://res.cloudinary.com/demo-cloud/image/upload/f_auto,w_400/v1/toytale/products/a.png"), true);
    assert.equal(isCloudinaryImage("https://res.cloudinary.com/someone-else/image/upload/v1/a.png"), false, "another account");
    assert.equal(isCloudinaryImage("https://res.cloudinary.com/demo-cloud/video/upload/v1/a.mp4"), false);
    assert.equal(isCloudinaryImage("https://res.cloudinary.com/demo-cloud/image/upload/../../other/a.png"), false);
    assert.equal(isCloudinaryImage("http://res.cloudinary.com/demo-cloud/image/upload/v1/a.png"), false, "not https");
    assert.equal(isCloudinaryImage("https://evil.example/demo-cloud/image/upload/v1/a.png"), false);
    assert.equal(isCloudinaryImage("https://res.cloudinary.com.evil.example/demo-cloud/image/upload/v1/a.png"), false);
    assert.equal(isCloudinaryImage("javascript:alert(1)"), false);
    delete process.env.CLOUDINARY_URL;
    resetCloudinaryForTests();
    assert.equal(isCloudinaryImage(ok), false, "nothing is accepted when Cloudinary is not set up");
  });
});
