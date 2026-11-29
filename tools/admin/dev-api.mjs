// Servidor local para desarrollo: expone app/api/*.js en http://localhost:8787/api/*
// con las claves de keys/ (nunca se imprimen). En producción esto lo hace Vercel.
// Uso: node tools/admin/dev-api.mjs
import { existsSync, readFileSync } from "node:fs";
import { createServer } from "node:http";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
const key = (name) => readFileSync(join(ROOT, "keys", `${name}.json`), "utf8").trim();
process.env.SPONSOR_SECRET_KEY ??= key("sponsor");
process.env.DEMO_VALIDATOR_1_SECRET_KEY ??= key("validator1");
process.env.DEMO_VALIDATOR_2_SECRET_KEY ??= key("validator2");

const require = createRequire(join(ROOT, "app", "api", "x.js"));
const port = Number(process.env.PORT || 8787);

createServer(async (req, res) => {
  const name = new URL(req.url, "http://x").pathname.replace(/^\/api\//, "");
  const file = join(ROOT, "app", "api", `${name}.js`);
  res.status = (code) => ((res.statusCode = code), res);
  res.json = (body) => {
    res.setHeader("content-type", "application/json");
    res.end(JSON.stringify(body));
  };
  if (!/^[a-z-]+$/.test(name) || !existsSync(file)) return res.status(404).json({ error: "No existe" });
  let raw = "";
  for await (const chunk of req) raw += chunk;
  try {
    req.body = raw ? JSON.parse(raw) : {};
  } catch {
    req.body = {};
  }
  try {
    await require(file)(req, res);
  } catch (e) {
    console.error(name, e.message);
    if (!res.writableEnded) res.status(500).json({ error: "Error interno" });
  }
}).listen(port, () => console.log(`API local en http://localhost:${port}/api/`));
