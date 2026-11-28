/**
 * POST /api/predict
 *
 * Body: { "model": "logistic_regression", "patient": { ...ten fields... } }
 * Response: validated prediction, class scores, score band, input-profile
 * flags and model explanations. Nothing is retrained inside this function.
 *
 * Security notes:
 * - Cross-origin access is allowlisted; same-origin and localhost preview
 *   origins are always permitted. Set ALLOWED_ORIGINS in production.
 * - Request bodies are capped at 1 MB and oversized bodies return a clean 413.
 * - Unexpected failures return a generic 500 without internal details.
 * - There is no in-memory rate limiter: serverless instances do not share
 *   memory, so reliable limits belong at the platform/CDN layer.
 */

const { predict, predictAll, validatePatient, modelCatalog, BUNDLE } = require("./_engine");

const MAX_BODY_BYTES = 1e6;
const DEFAULT_ALLOWED_ORIGINS = [
  "http://localhost:4173",
  "http://127.0.0.1:4173",
  "http://localhost:3000",
  "http://127.0.0.1:3000",
];

function json(res, status, payload) {
  res.statusCode = status;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("Cache-Control", "no-store");
  res.end(JSON.stringify(payload));
}

function configuredOrigins() {
  return String(process.env.ALLOWED_ORIGINS || "")
    .split(",")
    .map((value) => value.trim())
    .filter((value) => value && value !== "*");
}

function isSameOrigin(req, origin) {
  try {
    const host = req.headers.host;
    if (!host) return false;
    return new URL(origin).host === host;
  } catch (error) {
    return false;
  }
}

function originAllowed(req, origin) {
  if (!origin) return true;
  if (DEFAULT_ALLOWED_ORIGINS.includes(origin)) return true;
  if (configuredOrigins().includes(origin)) return true;
  return isSameOrigin(req, origin);
}

function applyCors(req, res) {
  res.setHeader("Vary", "Origin");
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Referrer-Policy", "no-referrer");
  const origin = req.headers.origin;
  if (origin && originAllowed(req, origin)) {
    res.setHeader("Access-Control-Allow-Origin", origin);
    res.setHeader("Access-Control-Allow-Methods", "POST, GET, OPTIONS");
    res.setHeader("Access-Control-Allow-Headers", "Content-Type");
    res.setHeader("Access-Control-Max-Age", "600");
  }
}

function bodyError(message, statusCode) {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    if (req.body && typeof req.body === "object") {
      resolve(req.body);
      return;
    }

    const declared = Number(req.headers["content-length"] || 0);
    if (Number.isFinite(declared) && declared > MAX_BODY_BYTES) {
      // Drain the remaining stream so the client can still read the 413.
      req.resume();
      reject(bodyError("Request body too large.", 413));
      return;
    }

    let raw = "";
    let size = 0;
    let tooLarge = false;
    req.on("data", (chunk) => {
      if (tooLarge) return;
      size += chunk.length;
      if (size > MAX_BODY_BYTES) {
        tooLarge = true;
        raw = "";
        return;
      }
      raw += chunk;
    });
    req.on("end", () => {
      if (tooLarge) {
        reject(bodyError("Request body too large.", 413));
        return;
      }
      if (!raw) {
        resolve({});
        return;
      }
      try {
        resolve(JSON.parse(raw));
      } catch (error) {
        reject(bodyError("Request body must be valid JSON.", 400));
      }
    });
    req.on("error", () => {
      reject(bodyError("The request body could not be read.", 400));
    });
  });
}

module.exports = async function handler(req, res) {
  applyCors(req, res);

  const origin = req.headers.origin;
  if (origin && !originAllowed(req, origin)) {
    json(res, 403, { ok: false, error: "Origin not allowed." });
    return;
  }

  if (req.method === "OPTIONS") {
    res.statusCode = 204;
    res.end();
    return;
  }

  if (req.method === "GET") {
    json(res, 200, {
      ok: true,
      service: "CardioCare heart-disease prediction API",
      trained_at: BUNDLE.created_at,
      decision_rule: "The model classification is positive when the model output score is >= 0.50.",
      models: modelCatalog(),
      note: "POST { model, patient } to receive a prediction.",
    });
    return;
  }

  if (req.method !== "POST") {
    res.setHeader("Allow", "POST, GET, OPTIONS");
    json(res, 405, { ok: false, error: "Method not allowed. Use POST." });
    return;
  }

  let body;
  try {
    body = await readBody(req);
  } catch (error) {
    if (error && error.statusCode === 413) {
      json(res, 413, {
        ok: false,
        error: "Request body too large. The limit is 1 MB.",
      });
      return;
    }
    if (error && error.statusCode === 400) {
      json(res, 400, {
        ok: false,
        error:
          error.message === "Request body must be valid JSON."
            ? error.message
            : "The request body could not be read.",
      });
      return;
    }
    json(res, 400, { ok: false, error: "The request body could not be read." });
    return;
  }

  if (!body || typeof body !== "object" || Array.isArray(body)) {
    json(res, 400, { ok: false, error: "Request body must be a JSON object." });
    return;
  }

  const requestedModel = typeof body.model === "string" ? body.model : "";
  const modelKey = requestedModel || (BUNDLE.model_order.includes("logistic_regression")
    ? "logistic_regression"
    : BUNDLE.model_order[0]);

  if (!BUNDLE.models[modelKey]) {
    json(res, 400, {
      ok: false,
      error: `Unknown model "${modelKey}".`,
      available: BUNDLE.model_order,
    });
    return;
  }

  const validation = validatePatient(body.patient || {});
  if (!validation.valid) {
    json(res, 422, {
      ok: false,
      error: "Validation failed.",
      errors: validation.errors,
      warnings: validation.warnings,
    });
    return;
  }

  try {
    const result = predict(modelKey, validation.values);
    const all = predictAll(validation.values);
    const comparison = Object.fromEntries(
      Object.entries(all).map(([key, value]) => [
        key,
        {
          name: value.model_name,
          probability: value.probability,
          prediction: value.prediction,
        },
      ])
    );
    json(res, 200, {
      ok: true,
      ...result,
      comparison,
      warnings: validation.warnings,
    });
  } catch (error) {
    // Keep diagnostics in the platform log; never return internal details.
    console.error(
      "[api/predict] Unexpected prediction failure:",
      error && error.stack ? error.stack : error
    );
    json(res, 500, {
      ok: false,
      error: "An internal error occurred while processing the prediction.",
    });
  }
};
