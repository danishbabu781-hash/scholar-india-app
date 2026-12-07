import fs from "node:fs/promises";
import path from "node:path";

const apiKey = (process.env.OGD_API_KEY || "").trim();
const resourceIdsRaw = (process.env.OGD_RESOURCE_IDS || "").trim();
const outputPath = path.resolve("data/ogd-scholarships.json");

function extractResourceId(rawValue) {
  const trimmed = String(rawValue || "").trim();
  const match = trimmed.match(/\/resource\/([^/?#]+)/i);
  return match ? match[1] : trimmed;
}

function pickRecordField(record, candidates) {
  const entries = Object.entries(record || {});
  for (const candidate of candidates) {
    const found = entries.find(([k]) => k.toLowerCase() === candidate.toLowerCase());
    if (found && found[1] !== null && found[1] !== undefined && String(found[1]).trim() !== "") {
      return String(found[1]).trim();
    }
  }
  for (const candidate of candidates) {
    const found = entries.find(([k]) => k.toLowerCase().includes(candidate.toLowerCase()));
    if (found && found[1] !== null && found[1] !== undefined && String(found[1]).trim() !== "") {
      return String(found[1]).trim();
    }
  }
  return "";
}

function mapRecordToScholarship(record, meta, idx) {
  const schemeTitle =
    pickRecordField(record, ["scheme_name", "scholarship_name", "scheme", "name", "title", "program"]) ||
    `${meta.title} — Entry #${idx + 1}`;
  const stateName = pickRecordField(record, ["state_ut", "state_name", "state", "ut"]);
  const ministry = pickRecordField(record, ["ministry", "department", "nodal_agency", "provider", "agency"]);
  const amountRaw = pickRecordField(record, ["amount", "scholarship_amount", "award", "benefit", "assistance"]);
  const summaryRaw = pickRecordField(record, ["description", "desc", "details", "objective", "remarks"]);
  const urlRaw = pickRecordField(record, ["url", "portal_url", "website", "link"]);

  const numericDigits = Number(String(amountRaw || "").replace(/[^0-9]/g, ""));
  const kvPairs = Object.entries(record || {})
    .filter(([, val]) => val !== null && val !== undefined && String(val).trim() !== "")
    .map(([k, val]) => `${k}: ${val}`);

  const providerLabel = ministry || (stateName ? `Govt. of ${stateName}` : "Open Government Data (data.gov.in)");
  const providerType = stateName ? "State Portal" : "Central Govt";
  const portalUrl = /^https?:\/\//i.test(urlRaw)
    ? urlRaw
    : `https://data.gov.in/search?title=${encodeURIComponent(schemeTitle)}`;

  return {
    id: `ogd-${meta.resourceId}-${idx}`,
    title: schemeTitle,
    provider: providerLabel,
    providerType,
    portalName: "data.gov.in OGD API",
    portalUrl,
    states: stateName ? [stateName] : ["All India"],
    levels: ["Diploma", "UG", "PG", "PhD"],
    streams: [
      "General / Any Stream",
      "Engineering & Tech",
      "Medical & Allied",
      "Science",
      "Arts / Commerce / Humanities",
      "Management / Law"
    ],
    categories: ["General", "OBC", "SC", "ST", "EWS", "Minority", "PwD"],
    gender: "All",
    maxIncome: null,
    minMarks: 0,
    awardDisplay: amountRaw || "See Official Record Details",
    awardAmountNumeric: Number.isFinite(numericDigits) && numericDigits > 0 ? numericDigits : 25000,
    window: meta.updatedDate ? `Dataset Updated ${meta.updatedDate.slice(0, 10)}` : "Synced data.gov.in Record",
    summary: summaryRaw || kvPairs.slice(0, 3).join(" • ") || meta.title,
    benefitsDetail: kvPairs.join(" | ") || meta.desc || "Synced from Open Government Data Platform India (data.gov.in).",
    eligibilityNotes: `Synced from data.gov.in resource (${meta.resourceId}). Verify scheme-specific eligibility on the official ministry or state portal.`,
    documents: [
      "Aadhaar Card & Bank Passbook",
      "Bonafide Student Certificate",
      "Previous Academic Marksheet",
      "Category / Income Certificate (if applicable)"
    ],
    applicationSteps: [
      `Review the data.gov.in record attributes above (Resource: ${meta.resourceId}).`,
      "Visit the official dataset or National Scholarship Portal link below to verify active dates.",
      "Prepare your Aadhaar, bonafide, and category/income documents before applying."
    ],
    tags: ["data.gov.in", "ogd", stateName || "india", ...kvPairs.slice(0, 3)].map((t) => String(t).toLowerCase()),
    isOgdApi: true
  };
}

async function run() {
  if (!apiKey || !resourceIdsRaw) {
    console.log("OGD_API_KEY or OGD_RESOURCE_IDS secret not set; skipping sync and keeping existing data/ogd-scholarships.json.");
    return;
  }

  const resourceIds = resourceIdsRaw
    .split(/[\s,]+/)
    .map(extractResourceId)
    .filter(Boolean);

  const synced = [];

  for (const resourceId of resourceIds) {
    const endpoint = `https://api.data.gov.in/resource/${encodeURIComponent(resourceId)}?api-key=${encodeURIComponent(apiKey)}&format=json&limit=100`;
    const res = await fetch(endpoint);
    if (!res.ok) {
      throw new Error(`data.gov.in request failed for ${resourceId}: HTTP ${res.status}`);
    }
    const payload = await res.json();
    if (!Array.isArray(payload.records)) {
      throw new Error(`Invalid records array returned for ${resourceId}`);
    }

    const meta = {
      resourceId,
      title: payload.title || "data.gov.in Dataset",
      desc: payload.desc || "",
      updatedDate: payload.updated_date || ""
    };

    payload.records.forEach((record, idx) => {
      synced.push(mapRecordToScholarship(record, meta, idx));
    });
  }

  await fs.mkdir(path.dirname(outputPath), { recursive: true });
  await fs.writeFile(outputPath, JSON.stringify(synced, null, 2) + "\n", "utf8");
  console.log(`Synced ${synced.length} scholarship record(s) into data/ogd-scholarships.json.`);
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
