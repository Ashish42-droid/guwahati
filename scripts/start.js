#!/usr/bin/env node
/**
 * Single-command launcher for Spend It Right (Python ML + Express + React).
 * Cross-platform (Windows, macOS, Linux) using only Node.js built-in modules.
 *
 * Usage:
 *   npm start                    # Setup if needed, build UI, serve everything on http://localhost:5000
 *   npm run dev                  # Same + Vite hot-reload dev server on http://localhost:5173
 *   npm run setup                # Install dependencies & build UI without starting servers
 *   node scripts/start.js --rebuild  # Force rebuilding client/dist before starting
 */

import fs from "node:fs";
import http from "node:http";
import net from "node:net";
import path from "node:path";
import { spawn, spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const SERVER_DIR = path.join(ROOT, "server");
const CLIENT_DIR = path.join(ROOT, "client");
const DATA_DIR = path.join(ROOT, "data");
const ENV_PATH = path.join(ROOT, ".env");
const ENV_EXAMPLE_PATH = path.join(ROOT, ".env.example");
const REQUIREMENTS_PATH = path.join(ROOT, "requirements.txt");
const IS_WIN = process.platform === "win32";

const args = new Set(process.argv.slice(2));
const DEV_MODE = args.has("--dev");
const SETUP_ONLY = args.has("--setup-only");
const FORCE_REBUILD = args.has("--rebuild");

if (args.has("--help") || args.has("-h")) {
  console.log(`Spend It Right — Single-Command Launcher

Usage:
  npm start                         Run full app on http://localhost:<PORT> (default 5000)
  npm run dev                       Run with Vite dev server hot reload on http://localhost:5173
  npm run setup                     Install Python/Node dependencies and build the UI only
  node scripts/start.js --rebuild   Force rebuilding client/dist before starting
`);
  process.exit(0);
}

const REQUIRED_PY_MODULES = [
  "fastapi",
  "uvicorn",
  "sklearn",
  "pandas",
  "numpy",
  "pydantic",
  "datasets",
  "huggingface_hub",
  "pyarrow",
  "joblib",
  "dotenv",
  "requests",
];

const LOCAL_HOSTS = new Set(["127.0.0.1", "localhost", "::1", "0.0.0.0"]);

function log(tag, msg) {
  console.log(`[${tag}] ${msg}`);
}

function fail(msg) {
  console.error(`\n[ERROR] ${msg}\n`);
  process.exit(1);
}

function ensureEnvFile() {
  if (!fs.existsSync(ENV_PATH) && fs.existsSync(ENV_EXAMPLE_PATH)) {
    fs.copyFileSync(ENV_EXAMPLE_PATH, ENV_PATH);
    log("Setup", "Created .env from .env.example (GEMINI_API_KEY is optional).");
  }
}

function loadDotEnv() {
  if (!fs.existsSync(ENV_PATH)) return;
  const content = fs.readFileSync(ENV_PATH, "utf-8");
  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) continue;
    const stripped = line.startsWith("export ") ? line.slice(7).trim() : line;
    const eqIdx = stripped.indexOf("=");
    if (eqIdx === -1) continue;
    const key = stripped.slice(0, eqIdx).trim();
    let val = stripped.slice(eqIdx + 1).trim();
    if (
      (val.startsWith('"') && val.endsWith('"')) ||
      (val.startsWith("'") && val.endsWith("'"))
    ) {
      val = val.slice(1, -1);
    }
    if (key && process.env[key] === undefined) {
      process.env[key] = val;
    }
  }
}

function parsePort(raw, fallback) {
  const n = Number(raw || fallback);
  if (!Number.isInteger(n) || n < 1 || n > 65535) {
    fail(`Invalid port "${raw}". Expected an integer between 1 and 65535.`);
  }
  return n;
}

function parseMlConfig(rawUrl) {
  try {
    const u = new URL(rawUrl);
    const isLocal = LOCAL_HOSTS.has(u.hostname);
    const port = u.port ? parsePort(u.port, 8000) : u.protocol === "https:" ? 443 : 80;
    return {
      url: rawUrl.replace(/\/+$/, ""),
      isLocal,
      port,
      healthUrl: isLocal ? `http://127.0.0.1:${port}/api/health` : `${rawUrl.replace(/\/+$/, "")}/api/health`,
    };
  } catch {
    fail(`Invalid ML_API_URL "${rawUrl}" in .env.`);
  }
}

function checkPortFree(port, label) {
  return new Promise((resolve) => {
    const srv = net.createServer();
    srv.once("error", (err) => {
      if (err.code === "EADDRINUSE") {
        resolve(false);
      } else {
        resolve(true);
      }
    });
    srv.once("listening", () => {
      srv.close(() => resolve(true));
    });
    srv.listen(port, "127.0.0.1");
  }).then((free) => {
    if (!free) {
      fail(
        `Port ${port} (${label}) is already in use.\n` +
          `Stop the process using port ${port}, or update ${label === "Express" ? "PORT" : label === "Python ML" ? "ML_API_URL" : "Vite port"} in .env.`
      );
    }
  });
}

function runSync(cmd, cmdArgs, options = {}) {
  const res = spawnSync(cmd, cmdArgs, {
    cwd: ROOT,
    stdio: "inherit",
    ...options,
  });
  return res.status === 0;
}

function probePython(cmd, prefixArgs) {
  const res = spawnSync(
    cmd,
    [
      ...prefixArgs,
      "-c",
      "import sys; assert sys.version_info >= (3, 9); print(sys.executable)",
    ],
    { encoding: "utf-8", stdio: ["ignore", "pipe", "pipe"] }
  );
  if (res.status === 0) {
    return { cmd, prefixArgs, exe: (res.stdout || "").trim() };
  }
  return null;
}

function getMissingPythonModules(py) {
  const checkCode = [
    "import importlib.util, json",
    `mods = ${JSON.stringify(REQUIRED_PY_MODULES)}`,
    "missing = [m for m in mods if importlib.util.find_spec(m) is None]",
    "print(json.dumps(missing))",
  ].join("\n");
  const res = spawnSync(py.cmd, [...py.prefixArgs, "-c", checkCode], {
    encoding: "utf-8",
    stdio: ["ignore", "pipe", "pipe"],
  });
  if (res.status !== 0) return REQUIRED_PY_MODULES;
  try {
    return JSON.parse((res.stdout || "[]").trim());
  } catch {
    return REQUIRED_PY_MODULES;
  }
}

function ensurePythonEnv() {
  const venvDirs = [path.join(ROOT, ".venv"), path.join(ROOT, "venv")];
  for (const dir of venvDirs) {
    const exe = IS_WIN
      ? path.join(dir, "Scripts", "python.exe")
      : path.join(dir, "bin", "python");
    if (fs.existsSync(exe)) {
      const found = probePython(exe, []);
      if (found) {
        const missing = getMissingPythonModules(found);
        if (missing.length === 0) {
          log("Python", `Using virtualenv ${path.relative(ROOT, exe)}.`);
          return found;
        }
        log("Python", `Installing missing packages in ${path.relative(ROOT, dir)} (${missing.join(", ")})...`);
        const ok = runSync(found.cmd, ["-m", "pip", "install", "-r", REQUIREMENTS_PATH]);
        if (!ok) fail("Failed to install Python packages from requirements.txt.");
        return found;
      }
    }
  }

  const sysCandidates = IS_WIN
    ? [
        ["python", []],
        ["py", ["-3"]],
        ["python3", []],
      ]
    : [
        ["python3", []],
        ["python", []],
      ];

  let sysPy = null;
  for (const [cmd, pArgs] of sysCandidates) {
    const found = probePython(cmd, pArgs);
    if (found) {
      sysPy = found;
      break;
    }
  }

  if (!sysPy) {
    fail("Python 3.9+ was not found on PATH. Please install Python 3.9+ and try again.");
  }

  const missing = getMissingPythonModules(sysPy);
  if (missing.length === 0) {
    log("Python", `Using system Python (${sysPy.exe}).`);
    return sysPy;
  }

  const targetVenv = path.join(ROOT, ".venv");
  const venvExe = IS_WIN
    ? path.join(targetVenv, "Scripts", "python.exe")
    : path.join(targetVenv, "bin", "python");

  log("Python", `Missing packages (${missing.join(", ")}). Creating .venv and installing requirements.txt...`);
  const created = runSync(sysPy.cmd, [...sysPy.prefixArgs, "-m", "venv", targetVenv]);
  if (!created || !fs.existsSync(venvExe)) {
    fail(
      "Could not create Python virtual environment (.venv).\n" +
        "On Debian/Ubuntu, install python3-venv (e.g. `sudo apt-get install python3-venv`),\n" +
        "or install requirements manually (`pip install -r requirements.txt`) and re-run `npm start`."
    );
  }

  const installed = runSync(venvExe, ["-m", "pip", "install", "-r", REQUIREMENTS_PATH]);
  if (!installed) {
    fail("Failed to install Python dependencies from requirements.txt into .venv.");
  }

  const venvPy = probePython(venvExe, []);
  if (!venvPy) fail("Created .venv, but failed to launch Python inside it.");
  const stillMissing = getMissingPythonModules(venvPy);
  if (stillMissing.length > 0) {
    fail(`Python packages still missing after install: ${stillMissing.join(", ")}`);
  }
  log("Python", "Virtual environment .venv ready.");
  return venvPy;
}

function runNpm(cwd, npmArgs) {
  const npmCmd = IS_WIN ? "npm.cmd" : "npm";
  return runSync(npmCmd, npmArgs, { cwd, shell: IS_WIN });
}

function ensureNodeDeps() {
  const serverReady =
    fs.existsSync(path.join(SERVER_DIR, "node_modules", "express")) &&
    fs.existsSync(path.join(SERVER_DIR, "node_modules", "mongoose"));
  if (!serverReady) {
    log("Server", "Installing server dependencies...");
    if (!runNpm(SERVER_DIR, ["install"])) {
      fail("Failed to install server dependencies (`cd server && npm install`).");
    }
  }

  const clientReady =
    fs.existsSync(path.join(CLIENT_DIR, "node_modules", "vite")) &&
    fs.existsSync(path.join(CLIENT_DIR, "node_modules", "react"));
  if (!clientReady) {
    log("Client", "Installing client dependencies...");
    if (!runNpm(CLIENT_DIR, ["install"])) {
      fail("Failed to install client dependencies (`cd client && npm install`).");
    }
  }
}

function getNewestMtime(targetPath) {
  if (!fs.existsSync(targetPath)) return 0;
  const stat = fs.statSync(targetPath);
  if (!stat.isDirectory()) return stat.mtimeMs;
  let newest = 0;
  for (const entry of fs.readdirSync(targetPath, { withFileTypes: true })) {
    const full = path.join(targetPath, entry.name);
    const mtime = getNewestMtime(full);
    if (mtime > newest) newest = mtime;
  }
  return newest;
}

function ensureClientBuild() {
  const distIndex = path.join(CLIENT_DIR, "dist", "index.html");
  let needsBuild = FORCE_REBUILD || !fs.existsSync(distIndex);

  if (!needsBuild) {
    const distMtime = fs.statSync(distIndex).mtimeMs;
    const sources = [
      path.join(CLIENT_DIR, "index.html"),
      path.join(CLIENT_DIR, "package.json"),
      path.join(CLIENT_DIR, "vite.config.js"),
      path.join(CLIENT_DIR, "src"),
      path.join(CLIENT_DIR, "public"),
    ];
    const newestSrc = Math.max(...sources.map(getNewestMtime));
    needsBuild = newestSrc > distMtime;
  }

  if (needsBuild) {
    log("Client", "Building React frontend (client/dist)...");
    if (!runNpm(CLIENT_DIR, ["run", "build"])) {
      fail("Failed to build React frontend (`cd client && npm run build`).");
    }
  } else {
    log("Client", "Using up-to-date build in client/dist (pass --rebuild to force).");
  }
}

function pipePrefixed(stream, prefix, output) {
  let buffer = "";
  stream.on("data", (chunk) => {
    buffer += chunk.toString();
    const lines = buffer.split(/\r?\n/);
    buffer = lines.pop() ?? "";
    for (const line of lines) {
      if (line.length > 0) output.write(`[${prefix}] ${line}\n`);
    }
  });
  stream.on("end", () => {
    if (buffer.length > 0) output.write(`[${prefix}] ${buffer}\n`);
  });
}

function httpGetJson(url, timeoutMs = 2000) {
  return new Promise((resolve) => {
    const req = http.get(url, { timeout: timeoutMs }, (res) => {
      let body = "";
      res.on("data", (chunk) => {
        body += chunk;
      });
      res.on("end", () => {
        if (res.statusCode && res.statusCode >= 200 && res.statusCode < 300) {
          try {
            resolve({ ok: true, status: res.statusCode, data: JSON.parse(body) });
          } catch {
            resolve({ ok: true, status: res.statusCode, data: null });
          }
        } else {
          resolve({ ok: false, status: res.statusCode || 0, data: null });
        }
      });
    });
    req.on("timeout", () => {
      req.destroy();
      resolve({ ok: false, status: 0, data: null });
    });
    req.on("error", () => resolve({ ok: false, status: 0, data: null }));
  });
}

async function waitForHttp(url, label, child, { maxWaitMs = 15 * 60_000, logEveryMs = 15_000 } = {}) {
  const start = Date.now();
  let lastNotice = start;
  while (Date.now() - start < maxWaitMs) {
    if (child && child.exitCode !== null) {
      throw new Error(`${label} exited before becoming ready (code ${child.exitCode}).`);
    }
    const res = await httpGetJson(url);
    if (res.ok) return res.data;
    const now = Date.now();
    if (now - lastNotice >= logEveryMs) {
      const elapsed = Math.round((now - start) / 1000);
      log(label, `Still starting (${elapsed}s elapsed)...`);
      lastNotice = now;
    }
    await new Promise((r) => setTimeout(r, 500));
  }
  throw new Error(`Timed out waiting for ${label} at ${url}.`);
}

function killChildTree(child) {
  return new Promise((resolve) => {
    if (!child || child.exitCode !== null || child.killed) {
      return resolve();
    }
    if (IS_WIN) {
      spawnSync("taskkill", ["/pid", String(child.pid), "/T", "/F"], { stdio: "ignore" });
      return resolve();
    }
    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      resolve();
    };
    const timer = setTimeout(() => {
      try {
        process.kill(-child.pid, "SIGKILL");
      } catch {
        try {
          child.kill("SIGKILL");
        } catch {
          // already exited
        }
      }
      finish();
    }, 3000);
    child.once("exit", () => {
      clearTimeout(timer);
      finish();
    });
    try {
      process.kill(-child.pid, "SIGTERM");
    } catch {
      try {
        child.kill("SIGTERM");
      } catch {
        clearTimeout(timer);
        finish();
      }
    }
  });
}

async function main() {
  ensureEnvFile();
  loadDotEnv();

  const port = parsePort(process.env.PORT, 5000);
  const ml = parseMlConfig(process.env.ML_API_URL || "http://127.0.0.1:8000");

  log("Start", "Checking Python and Node dependencies...");
  const py = ensurePythonEnv();
  ensureNodeDeps();

  if (!DEV_MODE) {
    ensureClientBuild();
  }

  if (SETUP_ONLY) {
    log("Setup", "All dependencies and frontend build are ready. Run `npm start` to launch.");
    return;
  }

  if (ml.isLocal) {
    await checkPortFree(ml.port, "Python ML");
  }
  await checkPortFree(port, "Express");
  if (DEV_MODE) {
    await checkPortFree(5173, "Vite");
  }

  const children = [];
  let shuttingDown = false;

  async function shutdown(exitCode = 0) {
    if (shuttingDown) return;
    shuttingDown = true;
    console.log("");
    log("Stop", "Shutting down all services...");
    await Promise.all([...children].reverse().map(killChildTree));
    process.exit(exitCode);
  }

  process.on("SIGINT", () => shutdown(0));
  process.on("SIGTERM", () => shutdown(0));
  process.on("SIGHUP", () => shutdown(0));

  function trackChild(label, child) {
    children.push(child);
    pipePrefixed(child.stdout, label, process.stdout);
    pipePrefixed(child.stderr, label, process.stderr);
    child.on("error", (err) => {
      if (!shuttingDown) {
        console.error(`[${label}] Failed to start: ${err.message}`);
        shutdown(1);
      }
    });
    child.on("exit", (code, signal) => {
      if (!shuttingDown) {
        const why = signal ? `signal ${signal}` : `code ${code}`;
        console.error(`\n[${label}] Exited unexpectedly (${why}).`);
        shutdown(code || 1);
      }
    });
  }

  try {
    let mlHealth = null;
    if (ml.isLocal) {
      const hasCache =
        fs.existsSync(path.join(DATA_DIR, "runtime_engine.joblib")) &&
        fs.existsSync(path.join(DATA_DIR, "validation_cache.json"));
      if (!hasCache) {
        log(
          "ML",
          "First run detected: downloading dataset (lingbow/tiktok-video-engagement-200k) and training ML models. Results are cached in data/ so future launches start fast."
        );
      } else {
        log("ML", `Starting Python ML service on http://127.0.0.1:${ml.port}...`);
      }

      const mlChild = spawn(
        py.cmd,
        [...py.prefixArgs, "-m", "uvicorn", "backend.main:app", "--host", "127.0.0.1", "--port", String(ml.port)],
        {
          cwd: ROOT,
          detached: !IS_WIN,
          stdio: ["ignore", "pipe", "pipe"],
          env: { ...process.env, PYTHONUNBUFFERED: "1" },
        }
      );
      trackChild("ML", mlChild);
      mlHealth = await waitForHttp(ml.healthUrl, "ML", mlChild);
      log(
        "ML",
        `Ready (${mlHealth?.creators ?? "?"} creators, ${mlHealth?.posts ?? "?"} posts).`
      );
    } else {
      log("ML", `Using external ML service at ${ml.url}.`);
    }

    log("Server", `Starting Express gateway on http://localhost:${port}...`);
    const serverChild = spawn(process.execPath, ["index.js"], {
      cwd: SERVER_DIR,
      detached: !IS_WIN,
      stdio: ["ignore", "pipe", "pipe"],
      env: { ...process.env, PORT: String(port), ML_API_URL: ml.url },
    });
    trackChild("Server", serverChild);
    const expressHealth = await waitForHttp(
      `http://127.0.0.1:${port}/api/health`,
      "Server",
      serverChild,
      { maxWaitMs: 60_000, logEveryMs: 10_000 }
    );

    if (DEV_MODE) {
      log("Vite", "Starting Vite dev server on http://localhost:5173...");
      const viteBin = path.join(CLIENT_DIR, "node_modules", "vite", "bin", "vite.js");
      const viteChild = spawn(
        process.execPath,
        [viteBin, "--host", "127.0.0.1", "--port", "5173", "--strictPort"],
        {
          cwd: CLIENT_DIR,
          detached: !IS_WIN,
          stdio: ["ignore", "pipe", "pipe"],
          env: { ...process.env, API_PROXY_TARGET: `http://127.0.0.1:${port}` },
        }
      );
      trackChild("Vite", viteChild);
      await waitForHttp("http://127.0.0.1:5173/", "Vite", viteChild, {
        maxWaitMs: 60_000,
        logEveryMs: 10_000,
      });
    }

    const appUrl = DEV_MODE ? "http://localhost:5173" : `http://localhost:${port}`;
    const dbMode = expressHealth?.database || "unknown";
    const mlMode = expressHealth?.python_ml || "unknown";
    console.log("");
    console.log("============================================================");
    console.log(`  Spend It Right is running!`);
    console.log(`  Website:   ${appUrl}`);
    if (DEV_MODE) {
      console.log(`  API Proxy: http://localhost:${port}/api`);
    }
    console.log(`  ML Engine: ${ml.url} (${mlMode})`);
    console.log(`  Database:  ${dbMode}`);
    console.log("  Press Ctrl+C to stop all servers.");
    console.log("============================================================");
    console.log("");
  } catch (err) {
    console.error(`\n[ERROR] ${err.message}`);
    await shutdown(1);
  }
}

main();
