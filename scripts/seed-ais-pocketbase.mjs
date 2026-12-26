import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, "..");
const ENV_LOCAL_PATH = path.join(ROOT_DIR, ".env.local");
const SEED_JSON_PATH = path.join(ROOT_DIR, "ais_programs_seed.json");
const PUBLIC_DIR = path.join(ROOT_DIR, "public");

const IMAGE_MIME_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/avif",
];

const FALLBACK_EVENTS_SEED = [
  {
    title: "Annual Sports Day",
    description:
      "Healthy competition and team spirit on our FIFA-grade outdoor tracks and sun-shaded fields.",
    date: "Winter Term Milestone",
    year: "",
    category: "Sports & Wellness",
    location: "Winter Term Milestone",
    image: "https://images.unsplash.com/photo-1700914298569-8f396c0802bb",
    video: false,
    videoUrl: "",
  },
  {
    title: "Elementary Science Fair",
    description:
      "Young scientists formulating hypotheses, testing chemical reactions, and presenting findings to parents.",
    date: "Annual Showcase",
    year: "",
    category: "STEM & Innovation",
    location: "Discovery Atrium",
    image: "https://images.unsplash.com/photo-1758685734153-132c8620c1bd",
    video: false,
    videoUrl: "",
  },
  {
    title: "Sensory Garden & Eco-Harvest",
    description:
      "Learning sustainable agriculture, native flora, and botanical science hands-on on our green rooftop.",
    date: "Weekly Eco-Clubs",
    year: "",
    category: "Campus Traditions",
    location: "Weekly Eco-Clubs",
    image: "https://images.unsplash.com/photo-1657664043009-c4975cb4eed3",
    video: false,
    videoUrl: "",
  },
  {
    title: "Book Week Parade",
    description:
      "Beloved storybook characters come alive as students foster a lifelong love for reading and literary exploration.",
    date: "Spring Literary Festival",
    year: "",
    category: "Arts & Culture",
    location: "Spring Literary Festival",
    image: "https://images.unsplash.com/photo-1544717305-2782549b5136",
    video: false,
    videoUrl: "",
  },
  {
    title: "Studio Arts & Ceramic Craft",
    description:
      "Tactile creative exploration with clay modeling, water marbling, and Islamic geometric patterns.",
    date: "Weekly Elective",
    year: "",
    category: "Arts & Culture",
    location: "Sunlit Arts Pavilion",
    image: "https://images.unsplash.com/photo-1753164726456-487d6c6d1f9d",
    video: false,
    videoUrl: "",
  },
  {
    title: "Moving-Up & Musical Gala",
    description:
      "Violin ensembles, vocal harmonies, and celebration of student progression in our Qatar National Convention auditorium.",
    date: "End of Year Celebration",
    year: "",
    category: "Arts & Culture",
    location: "Grand Auditorium",
    image: "https://images.unsplash.com/photo-1644739827632-41155cb4f447",
    video: false,
    videoUrl: "",
  },
];

async function loadEnvFile(filePath) {
  let raw = "";
  try {
    raw = await fs.readFile(filePath, "utf8");
  } catch {
    return {};
  }

  const parsed = {};
  for (const line of raw.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;

    const eqIndex = trimmed.indexOf("=");
    if (eqIndex === -1) continue;

    const key = trimmed.slice(0, eqIndex).trim();
    let value = trimmed.slice(eqIndex + 1).trim();

    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }

    if (key) {
      parsed[key] = value;
    }
  }
  return parsed;
}

function mimeTypeForPath(filePath) {
  const ext = path.extname(filePath).toLowerCase();
  switch (ext) {
    case ".jpg":
    case ".jpeg":
      return "image/jpeg";
    case ".png":
      return "image/png";
    case ".webp":
      return "image/webp";
    case ".avif":
      return "image/avif";
    default:
      return "application/octet-stream";
  }
}

function extensionForMime(mimeType) {
  if (mimeType.includes("png")) return ".png";
  if (mimeType.includes("webp")) return ".webp";
  if (mimeType.includes("avif")) return ".avif";
  return ".jpg";
}

function slugify(value) {
  return String(value || "image")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "") || "image";
}

function extractImageFilename(imageField) {
  if (Array.isArray(imageField)) {
    const first = imageField.find(
      (entry) => typeof entry === "string" && entry.trim().length > 0,
    );
    return first ? first.trim() : "";
  }
  return typeof imageField === "string" ? imageField.trim() : "";
}

async function resolveImageBlob(imagePath, fallbackStem = "image") {
  if (!imagePath || typeof imagePath !== "string") {
    return null;
  }

  const trimmed = imagePath.trim();
  if (!trimmed) return null;

  if (trimmed.startsWith("http://") || trimmed.startsWith("https://")) {
    let fetchUrl = trimmed;
    try {
      const parsed = new URL(trimmed);
      if (
        parsed.hostname === "images.unsplash.com" &&
        !parsed.searchParams.has("w")
      ) {
        parsed.searchParams.set("auto", "format");
        parsed.searchParams.set("fit", "crop");
        parsed.searchParams.set("w", "1600");
        parsed.searchParams.set("q", "80");
        fetchUrl = parsed.toString();
      }
    } catch {
      // Keep original URL
    }

    const response = await fetch(fetchUrl, {
      signal: AbortSignal.timeout(15000),
    });
    if (!response.ok) {
      throw new Error(`Failed to download remote image (HTTP ${response.status})`);
    }
    const contentType =
      response.headers.get("content-type")?.split(";")[0]?.trim() ||
      "image/jpeg";
    const buffer = await response.arrayBuffer();
    const filename = `${slugify(fallbackStem)}${extensionForMime(contentType)}`;
    return {
      blob: new Blob([buffer], { type: contentType }),
      filename,
      source: "remote",
    };
  }

  const relativePath = trimmed.replace(/^\/+/, "");
  const fullPath = path.join(PUBLIC_DIR, relativePath);
  const bytes = await fs.readFile(fullPath);
  const mimeType = mimeTypeForPath(fullPath);
  const filename = path.basename(fullPath);
  return {
    blob: new Blob([bytes], { type: mimeType }),
    filename,
    source: fullPath,
  };
}

async function pbRequest(baseUrl, endpoint, options = {}) {
  const { token, method = "GET", body, headers = {} } = options;
  const reqHeaders = { ...headers };
  if (token) {
    reqHeaders.Authorization = `Bearer ${token}`;
  }

  let reqBody = body;
  if (body && !(body instanceof FormData) && typeof body !== "string") {
    reqHeaders["Content-Type"] = "application/json";
    reqBody = JSON.stringify(body);
  }

  const response = await fetch(`${baseUrl}${endpoint}`, {
    method,
    headers: reqHeaders,
    body: reqBody,
    signal: AbortSignal.timeout(30000),
  });

  const text = await response.text();
  let data = null;
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = text;
    }
  }

  return { ok: response.ok, status: response.status, data };
}

function buildProgramsCollectionPayload() {
  return {
    name: "ais_programs",
    type: "base",
    listRule: "",
    viewRule: "",
    createRule: null,
    updateRule: null,
    deleteRule: null,
    fields: [
      { name: "title", type: "text" },
      { name: "level", type: "text" },
      { name: "age_range", type: "text" },
      { name: "tagline", type: "text" },
      { name: "description", type: "text" },
      { name: "summary", type: "text" },
      { name: "badges", type: "json" },
      { name: "highlights", type: "json" },
      { name: "class_time", type: "text" },
      { name: "capacity", type: "text" },
      {
        name: "image",
        type: "file",
        maxSelect: 1,
        maxSize: 10485760,
        mimeTypes: IMAGE_MIME_TYPES,
      },
      { name: "order", type: "number" },
      { name: "created", type: "autodate", onCreate: true, onUpdate: false },
      { name: "updated", type: "autodate", onCreate: true, onUpdate: true },
    ],
  };
}

function buildEventsCollectionPayload() {
  return {
    name: "ais_events",
    type: "base",
    listRule: "",
    viewRule: "",
    createRule: null,
    updateRule: null,
    deleteRule: null,
    fields: [
      { name: "title", type: "text" },
      { name: "description", type: "text" },
      { name: "date", type: "text" },
      { name: "year", type: "text" },
      { name: "category", type: "text" },
      { name: "location", type: "text" },
      {
        name: "image",
        type: "file",
        maxSelect: 1,
        maxSize: 10485760,
        mimeTypes: IMAGE_MIME_TYPES,
      },
      { name: "video", type: "bool" },
      { name: "videoUrl", type: "text" },
      { name: "created", type: "autodate", onCreate: true, onUpdate: false },
      { name: "updated", type: "autodate", onCreate: true, onUpdate: true },
    ],
  };
}

async function ensureCollection(baseUrl, token, collectionName, createPayload) {
  const existing = await pbRequest(
    baseUrl,
    `/api/collections/${encodeURIComponent(collectionName)}`,
    { token },
  );

  if (existing.status === 404) {
    const created = await pbRequest(baseUrl, "/api/collections", {
      token,
      method: "POST",
      body: createPayload,
    });
    if (!created.ok) {
      throw new Error(
        `Failed to create collection "${collectionName}" (HTTP ${created.status}): ${JSON.stringify(created.data)}`,
      );
    }
    console.log(
      `[collection] Created "${collectionName}" with public read rules (listRule="", viewRule="").`,
    );
    return { status: "created", collection: created.data };
  }

  if (!existing.ok) {
    throw new Error(
      `Failed to inspect collection "${collectionName}" (HTTP ${existing.status}): ${JSON.stringify(existing.data)}`,
    );
  }

  const col = existing.data;
  const needsRuleUpdate = col.listRule !== "" || col.viewRule !== "";
  if (needsRuleUpdate) {
    const updated = await pbRequest(
      baseUrl,
      `/api/collections/${encodeURIComponent(col.id || collectionName)}`,
      {
        token,
        method: "PATCH",
        body: {
          listRule: "",
          viewRule: "",
        },
      },
    );
    if (!updated.ok) {
      throw new Error(
        `Failed to update public read rules on "${collectionName}" (HTTP ${updated.status}): ${JSON.stringify(updated.data)}`,
      );
    }
    console.log(
      `[collection] Existing "${collectionName}" updated to allow public reads (listRule="", viewRule="").`,
    );
    return { status: "rules-updated", collection: updated.data };
  }

  console.log(
    `[collection] Existing "${collectionName}" verified (public reads already enabled).`,
  );
  return { status: "verified", collection: col };
}

async function listAllRecords(baseUrl, collectionName, token) {
  const res = await pbRequest(
    baseUrl,
    `/api/collections/${encodeURIComponent(collectionName)}/records?perPage=200`,
    { token },
  );
  if (!res.ok) {
    throw new Error(
      `Failed to list "${collectionName}" records (HTTP ${res.status}): ${JSON.stringify(res.data)}`,
    );
  }
  return Array.isArray(res.data?.items) ? res.data.items : [];
}

async function seedPrograms(baseUrl, token) {
  const rawSeed = await fs.readFile(SEED_JSON_PATH, "utf8");
  const seedProgramsList = JSON.parse(rawSeed);
  if (!Array.isArray(seedProgramsList)) {
    throw new Error("ais_programs_seed.json must contain an array of programs.");
  }

  const existingRecords = await listAllRecords(baseUrl, "ais_programs", token);
  const byTitle = new Map();
  for (const record of existingRecords) {
    const key = String(record.title || "").trim().toLowerCase();
    if (key && !byTitle.has(key)) {
      byTitle.set(key, record);
    }
  }

  const summary = {
    created: 0,
    updated: 0,
    skipped: 0,
    records: [],
  };

  for (const program of seedProgramsList) {
    const title = String(program.title || "").trim();
    const key = title.toLowerCase();
    const existing = byTitle.get(key);

    if (existing) {
      const existingImage = extractImageFilename(existing.image);
      if (existingImage) {
        summary.skipped += 1;
        summary.records.push({
          title,
          id: existing.id,
          action: "skipped",
          image: existingImage,
        });
        continue;
      }

      const imageAsset = await resolveImageBlob(program.image, title);
      if (!imageAsset) {
        summary.skipped += 1;
        summary.records.push({
          title,
          id: existing.id,
          action: "skipped (no image in seed)",
          image: "",
        });
        continue;
      }

      const formData = new FormData();
      formData.append("image", imageAsset.blob, imageAsset.filename);

      const patched = await pbRequest(
        baseUrl,
        `/api/collections/ais_programs/records/${encodeURIComponent(existing.id)}`,
        {
          token,
          method: "PATCH",
          body: formData,
        },
      );
      if (!patched.ok) {
        throw new Error(
          `Failed to update image for program "${title}" (HTTP ${patched.status}): ${JSON.stringify(patched.data)}`,
        );
      }

      const populatedImage = extractImageFilename(patched.data?.image);
      summary.updated += 1;
      summary.records.push({
        title,
        id: existing.id,
        action: "updated-image",
        image: populatedImage,
      });
      continue;
    }

    const formData = new FormData();
    formData.append("title", title);
    formData.append("level", String(program.level ?? title));
    formData.append("age_range", String(program.age_range ?? ""));
    formData.append("tagline", String(program.tagline ?? ""));
    formData.append("description", String(program.description ?? ""));
    formData.append("summary", String(program.summary ?? ""));
    formData.append(
      "badges",
      JSON.stringify(Array.isArray(program.badges) ? program.badges : []),
    );
    formData.append(
      "highlights",
      JSON.stringify(
        Array.isArray(program.highlights) ? program.highlights : [],
      ),
    );
    formData.append("class_time", String(program.class_time ?? ""));
    formData.append("capacity", String(program.capacity ?? ""));
    formData.append("order", String(program.order ?? 0));

    const imageAsset = await resolveImageBlob(program.image, title);
    if (imageAsset) {
      formData.append("image", imageAsset.blob, imageAsset.filename);
    }

    const created = await pbRequest(
      baseUrl,
      "/api/collections/ais_programs/records",
      {
        token,
        method: "POST",
        body: formData,
      },
    );

    if (!created.ok) {
      throw new Error(
        `Failed to create program "${title}" (HTTP ${created.status}): ${JSON.stringify(created.data)}`,
      );
    }

    const populatedImage = extractImageFilename(created.data?.image);
    summary.created += 1;
    summary.records.push({
      title,
      id: created.data?.id ?? "",
      action: "created",
      image: populatedImage,
    });
  }

  return summary;
}

async function seedEventsIfEmpty(baseUrl, token) {
  const existingRecords = await listAllRecords(baseUrl, "ais_events", token);
  const seedTitles = new Set(
    FALLBACK_EVENTS_SEED.map((ev) => ev.title.trim().toLowerCase()),
  );
  const existingTitles = new Set(
    existingRecords
      .map((rec) => String(rec.title || "").trim().toLowerCase())
      .filter(Boolean),
  );

  const isPartialFallbackSeed =
    existingRecords.length > 0 &&
    existingRecords.length < FALLBACK_EVENTS_SEED.length &&
    [...existingTitles].every((title) => seedTitles.has(title));

  if (existingRecords.length > 0 && !isPartialFallbackSeed) {
    console.log(
      `[ais_events] Skipped seeding (${existingRecords.length} existing record(s) found and preserved).`,
    );
    return {
      created: 0,
      skipped: existingRecords.length,
      alreadyPopulated: true,
    };
  }

  let createdCount = 0;
  let skippedCount = 0;
  for (const ev of FALLBACK_EVENTS_SEED) {
    if (existingTitles.has(ev.title.trim().toLowerCase())) {
      skippedCount += 1;
      continue;
    }

    const formData = new FormData();
    formData.append("title", ev.title);
    formData.append("description", ev.description);
    formData.append("date", ev.date);
    formData.append("year", ev.year);
    formData.append("category", ev.category);
    formData.append("location", ev.location);
    formData.append("video", ev.video ? "true" : "false");
    formData.append("videoUrl", ev.videoUrl);

    if (ev.image) {
      try {
        const imageAsset = await resolveImageBlob(ev.image, ev.title);
        if (imageAsset) {
          formData.append("image", imageAsset.blob, imageAsset.filename);
        }
      } catch (error) {
        console.warn(
          `[ais_events] Warning: could not attach image for "${ev.title}": ${error.message}`,
        );
      }
    }

    const created = await pbRequest(
      baseUrl,
      "/api/collections/ais_events/records",
      {
        token,
        method: "POST",
        body: formData,
      },
    );

    if (!created.ok) {
      throw new Error(
        `Failed to create event "${ev.title}" (HTTP ${created.status}): ${JSON.stringify(created.data)}`,
      );
    }

    createdCount += 1;
  }

  console.log(
    `[ais_events] Seeded ${createdCount} fallback event record(s)${skippedCount ? ` (${skippedCount} already present)` : ""}.`,
  );
  return {
    created: createdCount,
    skipped: skippedCount,
    alreadyPopulated: false,
  };
}

async function verifyPublicReads(baseUrl) {
  console.log("\n--- Public Read Verification (Unauthenticated) ---");

  const programsRes = await pbRequest(
    baseUrl,
    "/api/collections/ais_programs/records?perPage=100",
  );
  if (!programsRes.ok) {
    throw new Error(
      `Unauthenticated GET ais_programs failed with HTTP ${programsRes.status}`,
    );
  }

  const programItems = Array.isArray(programsRes.data?.items)
    ? programsRes.data.items
    : [];
  console.log(
    `[verify] GET /api/collections/ais_programs/records -> HTTP ${programsRes.status} (${programItems.length} record(s))`,
  );

  let sampleFileUrl = "";
  let allImagesPopulated = programItems.length > 0;

  for (const item of programItems) {
    const filename = extractImageFilename(item.image);
    const fileUrl = filename
      ? `${baseUrl}/api/files/ais_programs/${encodeURIComponent(item.id)}/${encodeURIComponent(filename)}`
      : "";
    if (!filename) {
      allImagesPopulated = false;
    } else if (!sampleFileUrl) {
      sampleFileUrl = fileUrl;
    }
    console.log(
      `  - ${item.title} (id=${item.id}, order=${item.order ?? "n/a"}, badges=${Array.isArray(item.badges) ? item.badges.length : 0}, highlights=${Array.isArray(item.highlights) ? item.highlights.length : 0}) -> image=${filename || "<MISSING>"}${fileUrl ? ` | ${fileUrl}` : ""}`,
    );
  }

  if (!sampleFileUrl) {
    throw new Error("No populated program image filename found to verify.");
  }

  const imageRes = await fetch(sampleFileUrl, {
    signal: AbortSignal.timeout(15000),
  });
  console.log(
    `[verify] GET ${sampleFileUrl} -> HTTP ${imageRes.status} (${imageRes.headers.get("content-type") || "unknown"})`,
  );
  if (!imageRes.ok) {
    throw new Error(
      `Public file URL check failed with HTTP ${imageRes.status}`,
    );
  }

  const eventsRes = await pbRequest(
    baseUrl,
    "/api/collections/ais_events/records?perPage=100",
  );
  const eventItems = Array.isArray(eventsRes.data?.items)
    ? eventsRes.data.items
    : [];
  console.log(
    `[verify] GET /api/collections/ais_events/records -> HTTP ${eventsRes.status} (${eventItems.length} record(s))`,
  );

  if (!allImagesPopulated) {
    throw new Error("One or more ais_programs records are missing an image filename.");
  }
}

async function main() {
  const fileEnv = await loadEnvFile(ENV_LOCAL_PATH);
  const pbUrlRaw =
    process.env.NEXT_PUBLIC_POCKETBASE_URL ||
    process.env.POCKETBASE_URL ||
    fileEnv.NEXT_PUBLIC_POCKETBASE_URL ||
    fileEnv.POCKETBASE_URL ||
    "";
  const adminEmail =
    process.env.POCKETBASE_ADMIN_EMAIL || fileEnv.POCKETBASE_ADMIN_EMAIL || "";
  const adminPassword =
    process.env.POCKETBASE_ADMIN_PASSWORD ||
    fileEnv.POCKETBASE_ADMIN_PASSWORD ||
    "";

  const baseUrl = pbUrlRaw.trim().replace(/\/+$/, "");
  if (!baseUrl) {
    throw new Error(
      "Missing NEXT_PUBLIC_POCKETBASE_URL or POCKETBASE_URL in .env.local or environment.",
    );
  }
  if (!adminEmail || !adminPassword) {
    throw new Error(
      "Missing POCKETBASE_ADMIN_EMAIL or POCKETBASE_ADMIN_PASSWORD in .env.local or environment.",
    );
  }

  console.log(`[auth] Connecting to PocketBase at ${baseUrl}`);
  const authRes = await pbRequest(
    baseUrl,
    "/api/collections/_superusers/auth-with-password",
    {
      method: "POST",
      body: {
        identity: adminEmail,
        password: adminPassword,
      },
    },
  );

  if (!authRes.ok || !authRes.data?.token) {
    throw new Error(
      `Superuser authentication failed (HTTP ${authRes.status}). Check credentials in .env.local.`,
    );
  }

  const token = authRes.data.token;
  console.log("[auth] Superuser authentication succeeded.");

  await ensureCollection(
    baseUrl,
    token,
    "ais_programs",
    buildProgramsCollectionPayload(),
  );
  await ensureCollection(
    baseUrl,
    token,
    "ais_events",
    buildEventsCollectionPayload(),
  );

  const programsSummary = await seedPrograms(baseUrl, token);
  console.log(
    `\n[ais_programs] Summary -> created: ${programsSummary.created}, updated: ${programsSummary.updated}, skipped: ${programsSummary.skipped}`,
  );
  for (const row of programsSummary.records) {
    console.log(
      `  - ${row.title}: ${row.action} | image populated: ${row.image ? `yes (${row.image})` : "no"}`,
    );
  }

  const eventsSummary = await seedEventsIfEmpty(baseUrl, token);
  console.log(
    `[ais_events] Summary -> created: ${eventsSummary.created}, skipped: ${eventsSummary.skipped}`,
  );

  await verifyPublicReads(baseUrl);
  console.log("\nDone: PocketBase seed and public read verification succeeded.");
}

main().catch((error) => {
  console.error(`[error] ${error.message}`);
  process.exitCode = 1;
});
