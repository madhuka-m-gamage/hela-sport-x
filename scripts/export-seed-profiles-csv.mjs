import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import ts from "typescript";

const require = createRequire(import.meta.url);
const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const seedPath = path.join(projectRoot, "data", "seed-profiles.ts");
const outputPath = path.join(projectRoot, "data", "seed-profiles.csv");
const source = fs.readFileSync(seedPath, "utf8");
const compiledSeed = ts.transpileModule(source, {
  compilerOptions: {
    module: ts.ModuleKind.CommonJS,
    target: ts.ScriptTarget.ES2020,
  },
}).outputText;
const seedModule = { exports: {} };

new Function("require", "module", "exports", compiledSeed)(
  require,
  seedModule,
  seedModule.exports,
);

const { seedProfiles } = seedModule.exports;
const columns = [
  "id",
  "slug",
  "name",
  "alternative_name",
  "name_si",
  "name_ta",
  "category",
  "subcategory",
  "sport_or_service",
  "description",
  "country",
  "province",
  "district",
  "city",
  "address",
  "latitude",
  "longitude",
  "official_website",
  "public_email",
  "public_phone",
  "source_urls",
  "source_type",
  "source_checked_at",
  "data_confidence",
  "profile_status",
  "verification_status",
  "duplicate_review_status",
  "created_at",
  "updated_at",
  "review_notes",
];

const expectedSource = (id) => {
  const sequence = Number(id.slice(2));
  if (sequence <= 32) return "https://mms.dosd.gov.lk/federations-2/";
  if (sequence <= 45) return "https://mms.dosd.gov.lk/about-us/sports-complex/";
  return "https://snsca.gov.lk/sports-venues-2/";
};

const ids = new Set(seedProfiles.map((profile) => profile.id));
if (seedProfiles.length !== 50 || ids.size !== 50) {
  throw new Error("Expected exactly 50 records with unique IDs.");
}

for (const profile of seedProfiles) {
  if (
    profile.source_urls.length !== 1 ||
    profile.source_urls[0] !== expectedSource(profile.id)
  ) {
    throw new Error(`Unexpected source URL for ${profile.id}.`);
  }
  if (
    profile.profile_status !== "UNCLAIMED" ||
    profile.verification_status !== "SOURCE_LISTED_PENDING_REVIEW"
  ) {
    throw new Error(`Unexpected initial status for ${profile.id}.`);
  }
}

for (const id of ["SH042", "SH049"]) {
  const profile = seedProfiles.find((candidate) => candidate.id === id);
  if (!profile || profile.duplicate_review_status !== "POSSIBLE_DUPLICATE") {
    throw new Error(`${id} must remain flagged as a possible duplicate.`);
  }
}

function serialize(value) {
  if (value === null || value === undefined) return "";
  if (Array.isArray(value)) return JSON.stringify(value);
  return String(value);
}

function escapeCsv(value) {
  const text = serialize(value);
  return /[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

const rows = [
  columns.join(","),
  ...seedProfiles.map((profile) =>
    columns.map((column) => escapeCsv(profile[column])).join(","),
  ),
];

fs.writeFileSync(outputPath, `${rows.join("\r\n")}\r\n`, "utf8");
console.log(`Exported ${seedProfiles.length} profiles to data/seed-profiles.csv`);
