import fs from "node:fs/promises";
import path from "node:path";

const DB_PATH = path.resolve("data/scholarships-db.json");
const issueBody = process.env.ISSUE_BODY || "";
const issueNumber = process.env.ISSUE_NUMBER || "0";

function extractJsonPayload(body) {
  const markerMatch = body.match(
    /<!--\s*SCHOLARINDIA_JSON_START\s*-->([\s\S]*?)<!--\s*SCHOLARINDIA_JSON_END\s*-->/i
  );
  let raw = markerMatch ? markerMatch[1] : "";
  if (!raw) {
    const fenceMatch = body.match(/```json\s*([\s\S]*?)```/i);
    raw = fenceMatch ? fenceMatch[1] : "";
  }
  raw = raw.replace(/```json|```/gi, "").trim();
  if (!raw) {
    throw new Error("No ScholarIndia JSON payload found in issue body.");
  }
  return JSON.parse(raw);
}

function normalizeArray(val, fallback) {
  if (!Array.isArray(val)) return fallback;
  const cleaned = val.map((v) => String(v).trim()).filter(Boolean);
  return cleaned.length > 0 ? cleaned : fallback;
}

function validateAndNormalize(record) {
  const required = ["title", "provider", "providerType", "portalUrl", "awardDisplay", "window", "summary"];
  for (const field of required) {
    if (!record || typeof record[field] !== "string" || !record[field].trim()) {
      throw new Error(`Missing required field: ${field}`);
    }
  }

  const portalUrl = record.portalUrl.trim();
  if (!/^https?:\/\//i.test(portalUrl)) {
    throw new Error("portalUrl must start with http:// or https://");
  }

  const title = record.title.trim().slice(0, 140);
  const slug = title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 36);

  return {
    id: `gh-${slug || "award"}-${issueNumber}`,
    title,
    provider: record.provider.trim().slice(0, 140),
    providerType: record.providerType.trim().slice(0, 60),
    portalName: String(record.portalName || `${record.provider.trim()} Portal`).slice(0, 140),
    portalUrl,
    states: normalizeArray(record.states, ["All India"]),
    levels: normalizeArray(record.levels, ["UG"]),
    streams: normalizeArray(record.streams, ["General / Any Stream"]),
    categories: normalizeArray(record.categories, ["General", "OBC", "SC", "ST", "EWS"]),
    gender: String(record.gender || "All").trim(),
    maxIncome: record.maxIncome === null || record.maxIncome === "" || record.maxIncome === undefined
      ? null
      : Number(record.maxIncome),
    minMarks: Math.max(0, Math.min(100, Number(record.minMarks || 0))),
    awardDisplay: record.awardDisplay.trim().slice(0, 80),
    awardAmountNumeric: Math.max(0, Number(record.awardAmountNumeric || 10000)),
    window: record.window.trim().slice(0, 80),
    summary: record.summary.trim().slice(0, 400),
    benefitsDetail: String(record.benefitsDetail || record.summary).trim().slice(0, 600),
    eligibilityNotes: String(record.eligibilityNotes || "").trim().slice(0, 400),
    documents: normalizeArray(record.documents, [
      "College ID / Bonafide Certificate",
      "Previous Academic Marksheet",
      "Family Income Proof",
      "Bank Passbook Copy & Government ID"
    ]),
    applicationSteps: normalizeArray(record.applicationSteps, [
      "Visit the official application portal link below.",
      "Fill in academic, personal, and family income details.",
      "Upload verification documents and submit before the deadline."
    ]),
    tags: normalizeArray(record.tags, ["partner", "community"]),
    isCommunitySubmitted: true
  };
}

async function main() {
  const parsed = extractJsonPayload(issueBody);
  const normalized = validateAndNormalize(parsed);

  let existing = [];
  try {
    const content = await fs.readFile(DB_PATH, "utf8");
    const parsedDb = JSON.parse(content);
    if (Array.isArray(parsedDb)) existing = parsedDb;
  } catch {
    existing = [];
  }

  const filtered = existing.filter(
    (item) => item && item.id !== normalized.id && String(item.title || "").toLowerCase() !== normalized.title.toLowerCase()
  );
  const updated = [normalized, ...filtered];

  await fs.mkdir(path.dirname(DB_PATH), { recursive: true });
  await fs.writeFile(DB_PATH, JSON.stringify(updated, null, 2) + "\n", "utf8");
  console.log(`Saved "${normalized.title}" (${normalized.id}) to data/scholarships-db.json`);
}

main().catch((err) => {
  console.error(err.message || err);
  process.exit(1);
});
