import { NextResponse } from "next/server";
import fs from "fs";
import path from "path";
import { prisma } from "@/lib/prisma";
import { decryptBackup, encryptBackup } from "@/lib/backup-crypto";
import {
  getAppRoot,
  getUploadsDir,
  resolveUploadedFilePath,
  sanitizeFileName,
} from "@/lib/upload-path";

export const dynamic = "force-dynamic";

const ALL_MODELS = [
  "Cabinet",
  "Patient",
  "Consultation",
  "RendezVous",
  "Radio",
  "BilanFile",
  "Ordonnance",
  "OrdonnanceItem",
  "Medicament",
  "Bilan",
  "BilanRecip",
  "BilanItem",
  "BilanType",
  "BilanTypeItem",
  "RecetteType",
  "RecetteTypeItem",
  "Traitement",
  "ConsultationTraitement",
  "Paiement",
  "Versement",
  "Vaccine",
  "Vaccination",
  "Justification",
  "JustificationType",
  "Depense",
];

// Reverse foreign-key dependency order (children before parents)
const DELETION_ORDER = [
  "OrdonnanceItem",
  "BilanItem",
  "BilanTypeItem",
  "RecetteTypeItem",
  "ConsultationTraitement",
  "Versement",
  "Paiement",
  "Radio",
  "BilanFile",
  "Justification",
  "Ordonnance",
  "BilanRecip",
  "Vaccination",
  "Consultation",
  "RendezVous",
  "Traitement",
  "Patient",
  "Medicament",
  "Bilan",
  "Vaccine",
  "BilanType",
  "RecetteType",
  "JustificationType",
  "Cabinet",
  "Depense",
];

// Parent-to-child dependency order for full restoration
const INSERTION_ORDER = [
  "Cabinet",
  "Medicament",
  "Bilan",
  "Vaccine",
  "JustificationType",
  "BilanType",
  "RecetteType",
  "Depense",
  "Patient",
  "BilanTypeItem",
  "RecetteTypeItem",
  "Traitement",
  "RendezVous",
  "Consultation",
  "Ordonnance",
  "OrdonnanceItem",
  "BilanRecip",
  "BilanItem",
  "Justification",
  "Vaccination",
  "Paiement",
  "Versement",
  "Radio",
  "BilanFile",
  "ConsultationTraitement",
];

const MODEL_META = {
  Cabinet: { delegate: "cabinet", dataKey: "cabinets" },
  Patient: { delegate: "patient", dataKey: "patients" },
  Consultation: { delegate: "consultation", dataKey: "consultations" },
  RendezVous: { delegate: "rendezVous", dataKey: "rendezVous" },
  Radio: { delegate: "radio", dataKey: "radios" },
  BilanFile: { delegate: "bilanFile", dataKey: "bilanFiles" },
  Ordonnance: { delegate: "ordonnance", dataKey: "ordonnances" },
  OrdonnanceItem: { delegate: "ordonnanceItem", dataKey: "ordonnanceItems" },
  Medicament: { delegate: "medicament", dataKey: "medicaments" },
  Bilan: { delegate: "bilan", dataKey: "bilans" },
  BilanRecip: { delegate: "bilanRecip", dataKey: "bilanRecips" },
  BilanItem: { delegate: "bilanItem", dataKey: "bilanItems" },
  BilanType: { delegate: "bilanType", dataKey: "bilanTypes" },
  BilanTypeItem: { delegate: "bilanTypeItem", dataKey: "bilanTypeItems" },
  RecetteType: { delegate: "recetteType", dataKey: "recetteTypes" },
  RecetteTypeItem: { delegate: "recetteTypeItem", dataKey: "recetteTypeItems" },
  Traitement: { delegate: "traitement", dataKey: "traitements" },
  ConsultationTraitement: {
    delegate: "consultationTraitement",
    dataKey: "consultationsTraitement",
  },
  Paiement: { delegate: "paiement", dataKey: "paiements" },
  Versement: { delegate: "versement", dataKey: "versements" },
  Vaccine: { delegate: "vaccine", dataKey: "vaccines" },
  Vaccination: { delegate: "vaccination", dataKey: "vaccinations" },
  Justification: { delegate: "justification", dataKey: "justifications" },
  JustificationType: {
    delegate: "justificationType",
    dataKey: "justificationTypes",
  },
  Depense: { delegate: "depense", dataKey: "depenses" },
};

const VALID_BLOOD_GROUPS = new Set([
  "A_POS",
  "A_NEG",
  "B_POS",
  "B_NEG",
  "AB_POS",
  "AB_NEG",
  "O_POS",
  "O_NEG",
]);

const VALID_TRAITEMENT_STATUTS = new Set(["EN_COURS", "TERMINE", "ANNULE"]);

class RestoreValidationError extends Error {
  constructor(message) {
    super(message);
    this.name = "RestoreValidationError";
  }
}

function parsePositiveInt(value, contextLabel) {
  if (value === undefined || value === null || value === "") {
    throw new RestoreValidationError(`${contextLabel} : identifiant entier positif requis.`);
  }
  const num = Number(value);
  if (!Number.isInteger(num) || num <= 0) {
    throw new RestoreValidationError(
      `${contextLabel} : identifiant invalide (${String(value)}).`,
    );
  }
  return num;
}

function parseOptionalPositiveInt(value, contextLabel) {
  if (value === undefined || value === null || value === "") return null;
  return parsePositiveInt(value, contextLabel);
}

function parseOptionalInt(value, contextLabel) {
  if (value === undefined || value === null || value === "") return null;
  const num = Number(value);
  if (!Number.isInteger(num)) {
    throw new RestoreValidationError(
      `${contextLabel} : entier invalide (${String(value)}).`,
    );
  }
  return num;
}

function parseRequiredFloat(value, contextLabel) {
  if (value === undefined || value === null || value === "") {
    throw new RestoreValidationError(`${contextLabel} : valeur numérique requise.`);
  }
  const num = Number(value);
  if (!Number.isFinite(num)) {
    throw new RestoreValidationError(
      `${contextLabel} : nombre invalide (${String(value)}).`,
    );
  }
  return num;
}

function parseOptionalFloat(value, fallback, contextLabel) {
  if (value === undefined || value === null || value === "") return fallback;
  return parseRequiredFloat(value, contextLabel);
}

function parseRequiredString(value, contextLabel) {
  if (typeof value !== "string" || value.trim().length === 0) {
    throw new RestoreValidationError(`${contextLabel} : chaîne de caractères non vide requise.`);
  }
  return value.trim();
}

function parseOptionalString(value, fallback = null) {
  if (value === undefined || value === null) return fallback;
  if (typeof value !== "string") return String(value);
  return value;
}

function parseRequiredDate(value, contextLabel) {
  if (value === undefined || value === null || value === "") {
    throw new RestoreValidationError(`${contextLabel} : date requise.`);
  }
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) {
    throw new RestoreValidationError(
      `${contextLabel} : date invalide (${String(value)}).`,
    );
  }
  return d;
}

function parseOptionalDate(value, fallback, contextLabel) {
  if (value === undefined || value === null || value === "") return fallback;
  return parseRequiredDate(value, contextLabel);
}

function assertUniqueId(seenSet, id, modelName, index) {
  if (id === undefined) return;
  if (seenSet.has(id)) {
    throw new RestoreValidationError(
      `${modelName}[${index}] : identifiant dupliqué (id=${id}).`,
    );
  }
  seenSet.add(id);
}

function assertUniqueValue(seenSet, value, modelName, fieldName, index) {
  if (seenSet.has(value)) {
    throw new RestoreValidationError(
      `${modelName}[${index}] : valeur dupliquée pour ${fieldName} ("${value}").`,
    );
  }
  seenSet.add(value);
}

function hasModelDelegate(client, modelName) {
  const meta = MODEL_META[modelName];
  return Boolean(meta && client && typeof client[meta.delegate]?.findMany === "function");
}

/**
 * Detect database provider ("postgresql" or "sqlite") outside of any transaction
 * so a fallback probe never aborts an active PostgreSQL transaction.
 */
async function detectDatabaseProvider(dbClient) {
  const dbUrl = (process.env.DATABASE_URL || "").toLowerCase();
  if (dbUrl.startsWith("postgres://") || dbUrl.startsWith("postgresql://")) {
    return "postgresql";
  }
  if (dbUrl.startsWith("file:") || dbUrl.includes("sqlite")) {
    return "sqlite";
  }

  try {
    const pgRes = await dbClient.$queryRawUnsafe("SELECT version();");
    if (
      Array.isArray(pgRes) &&
      typeof pgRes[0]?.version === "string" &&
      pgRes[0].version.toLowerCase().includes("postgresql")
    ) {
      return "postgresql";
    }
  } catch {
    // Not PostgreSQL; check SQLite below
  }

  try {
    const sqliteRes = await dbClient.$queryRawUnsafe("SELECT sqlite_version();");
    if (Array.isArray(sqliteRes) && sqliteRes.length > 0) {
      return "sqlite";
    }
  } catch {
    // Unknown provider
  }

  return "unknown";
}

/**
 * Synchronize auto-increment sequences with MAX(id) for PostgreSQL and SQLite.
 * Checks table existence first so non-existent optional tables (e.g. Versement)
 * never trigger failed queries inside an active transaction.
 */
async function syncAutoIncrementSequences(dbClient, dbProvider) {
  if (dbProvider === "postgresql") {
    const tableRows = await dbClient.$queryRawUnsafe(
      `SELECT tablename FROM pg_tables WHERE schemaname = 'public';`,
    );
    const existingTables = new Set(
      (Array.isArray(tableRows) ? tableRows : []).map((r) => r.tablename),
    );

    for (const table of ALL_MODELS) {
      if (!existingTables.has(table)) continue;

      const seqResult = await dbClient.$queryRawUnsafe(
        `SELECT pg_get_serial_sequence($1, 'id') AS seq;`,
        `"${table}"`,
      );
      const seqName = seqResult?.[0]?.seq;
      if (!seqName) continue;

      const maxResult = await dbClient.$queryRawUnsafe(
        `SELECT COALESCE(MAX("id"), 0) AS max_id FROM "${table}";`,
      );
      const maxId = Number(maxResult?.[0]?.max_id || 0);

      if (maxId > 0) {
        await dbClient.$queryRawUnsafe(
          `SELECT setval($1::regclass, $2::bigint, true);`,
          seqName,
          maxId,
        );
      } else {
        await dbClient.$queryRawUnsafe(
          `SELECT setval($1::regclass, 1, false);`,
          seqName,
        );
      }
    }
    return;
  }

  if (dbProvider === "sqlite") {
    const sqliteTables = await dbClient.$queryRawUnsafe(
      `SELECT name FROM sqlite_master WHERE type = 'table';`,
    );
    const existingTables = new Set(
      (Array.isArray(sqliteTables) ? sqliteTables : []).map((r) => r.name),
    );

    if (!existingTables.has("sqlite_sequence")) return;

    for (const table of ALL_MODELS) {
      if (!existingTables.has(table)) continue;

      const maxResult = await dbClient.$queryRawUnsafe(
        `SELECT COALESCE(MAX("id"), 0) AS max_id FROM "${table}";`,
      );
      const maxId = Number(maxResult?.[0]?.max_id || 0);

      await dbClient.$executeRawUnsafe(
        `DELETE FROM sqlite_sequence WHERE name = ?;`,
        table,
      );
      if (maxId > 0) {
        await dbClient.$executeRawUnsafe(
          `INSERT INTO sqlite_sequence (name, seq) VALUES (?, ?);`,
          table,
          maxId,
        );
      }
    }
  }
}

/**
 * Create an automatic encrypted pre-restore backup of the current database
 * before any destructive operation starts.
 */
async function createAutomaticPreRestoreBackup() {
  const backupDir = path.join(getAppRoot(), "backups");
  if (!fs.existsSync(/*turbopackIgnore: true*/ backupDir)) {
    fs.mkdirSync(/*turbopackIgnore: true*/ backupDir, { recursive: true });
  }

  const snapshotData = {};
  for (const modelName of ALL_MODELS) {
    const meta = MODEL_META[modelName];
    if (hasModelDelegate(prisma, modelName)) {
      snapshotData[meta.dataKey] = await prisma[meta.delegate].findMany();
    }
  }

  const attachments = [];
  const seenAttachmentKeys = new Set();
  const collectFile = (fileRef) => {
    if (!fileRef || typeof fileRef !== "string") return;
    if (
      fileRef.startsWith("data:") ||
      fileRef.startsWith("http://") ||
      fileRef.startsWith("https://")
    ) {
      return;
    }
    const resolved = resolveUploadedFilePath(fileRef);
    if (resolved.exists && !seenAttachmentKeys.has(resolved.url)) {
      try {
        const stat = fs.statSync(/*turbopackIgnore: true*/ resolved.fullPath);
        // Keep pre-restore embedded attachments bounded (<= 25 MB per file)
        if (stat.isFile() && stat.size > 0 && stat.size <= 25 * 1024 * 1024) {
          const contentBase64 = fs
            .readFileSync(/*turbopackIgnore: true*/ resolved.fullPath)
            .toString("base64");
          attachments.push({
            url: resolved.url,
            originalPath: fileRef,
            contentBase64,
          });
          seenAttachmentKeys.add(resolved.url);
        }
      } catch (err) {
        console.warn(
          `[Restore] Pre-restore attachment snapshot skipped for "${fileRef}":`,
          err.message,
        );
      }
    }
  };

  for (const r of snapshotData.radios || []) collectFile(r.fichier);
  for (const bf of snapshotData.bilanFiles || []) collectFile(bf.fichier);
  for (const c of snapshotData.cabinets || []) collectFile(c.logo);

  const payload = {
    app: "dentaire",
    version: "4.0.2",
    type: "auto-pre-restore",
    exportedAt: new Date().toISOString(),
    counts: {
      patients: (snapshotData.patients || []).length,
      consultations: (snapshotData.consultations || []).length,
      ordonnances: (snapshotData.ordonnances || []).length,
      medicaments: (snapshotData.medicaments || []).length,
      bilans: (snapshotData.bilans || []).length,
      vaccines: (snapshotData.vaccines || []).length,
      justifications: (snapshotData.justifications || []).length,
      depenses: (snapshotData.depenses || []).length,
    },
    data: snapshotData,
    ...(attachments.length > 0 ? { attachments } : {}),
  };

  const encryptedEnvelope = encryptBackup(payload, null, "dentaire");
  const timestamp = new Date().toISOString().replace(/[:.]/g, "-");
  const backupFilePath = path.join(backupDir, `auto_pre_restore_${timestamp}.cbak`);

  fs.writeFileSync(
    /*turbopackIgnore: true*/ backupFilePath,
    JSON.stringify(encryptedEnvelope, null, 2),
    "utf-8",
  );

  const stat = fs.statSync(/*turbopackIgnore: true*/ backupFilePath);
  if (!stat.isFile() || stat.size === 0) {
    throw new Error("Le fichier de sauvegarde automatique pré-restauration est vide.");
  }

  return backupFilePath;
}

/**
 * Normalize an attachment key/path to a safe relative path inside public/uploads.
 */
function normalizeUploadRelativePath(rawPath, defaultSubfolder = "") {
  if (!rawPath || typeof rawPath !== "string") {
    throw new RestoreValidationError("Chemin de fichier pièce jointe invalide.");
  }

  let rel = rawPath.trim().replace(/\\/g, "/");
  if (rel.startsWith("file://")) {
    rel = decodeURIComponent(rel.replace(/^file:\/\/\/?/, ""));
  }
  if (/^[a-zA-Z]:\//.test(rel)) {
    const idx = rel.toLowerCase().lastIndexOf("/uploads/");
    rel = idx >= 0 ? rel.slice(idx + "/uploads/".length) : path.basename(rel);
  }
  if (rel.startsWith("/uploads/")) {
    rel = rel.slice("/uploads/".length);
  } else if (rel.startsWith("uploads/")) {
    rel = rel.slice("uploads/".length);
  } else if (rel.startsWith("/")) {
    rel = rel.slice(1);
  }

  const segments = rel.split("/").filter(Boolean);
  if (segments.some((seg) => seg === ".." || seg === ".")) {
    throw new RestoreValidationError(
      `Chemin de pièce jointe non autorisé (traversée détectée) : ${rawPath}`,
    );
  }

  if (segments.length === 0) {
    throw new RestoreValidationError(`Nom de fichier manquant dans "${rawPath}".`);
  }

  const cleanSegments = segments.map((seg, i) =>
    i === segments.length - 1
      ? sanitizeFileName(seg)
      : seg.replace(/[^a-zA-Z0-9_\-]/g, "_"),
  );

  if (
    defaultSubfolder &&
    cleanSegments.length === 1 &&
    cleanSegments[0] !== defaultSubfolder
  ) {
    return path.posix.join(defaultSubfolder, cleanSegments[0]);
  }

  return cleanSegments.join("/");
}

function decodeAttachmentBuffer(rawContent, contextLabel) {
  if (Buffer.isBuffer(rawContent)) {
    if (rawContent.length === 0) {
      throw new RestoreValidationError(`${contextLabel} : contenu de fichier vide.`);
    }
    return rawContent;
  }

  if (typeof rawContent !== "string" || rawContent.trim().length === 0) {
    throw new RestoreValidationError(`${contextLabel} : contenu encodé manquant ou vide.`);
  }

  const trimmed = rawContent.trim();
  const dataUrlMatch = trimmed.match(/^data:([^;]+);base64,(.+)$/s);
  const base64Str = dataUrlMatch ? dataUrlMatch[2] : trimmed;

  const buf = Buffer.from(base64Str, "base64");
  if (buf.length === 0) {
    throw new RestoreValidationError(`${contextLabel} : échec du décodage Base64.`);
  }
  return buf;
}

function extensionFromMime(mimeType) {
  const mime = (mimeType || "").toLowerCase();
  if (mime.includes("png")) return ".png";
  if (mime.includes("jpeg") || mime.includes("jpg")) return ".jpg";
  if (mime.includes("webp")) return ".webp";
  if (mime.includes("gif")) return ".gif";
  if (mime.includes("svg")) return ".svg";
  if (mime.includes("pdf")) return ".pdf";
  return ".bin";
}

/**
 * Extract embedded attachment bytes (if present in the backup payload) and prepare
 * physical file writes + rollback state. Normalizes DB file references so all
 * restored Radio, BilanFile, and Cabinet.logo paths resolve cleanly.
 */
function prepareAndRestorePhysicalAttachments(parsedData, data, preparedRecords) {
  const uploadsDir = getUploadsDir();
  const embeddedByKey = new Map();
  const standaloneAttachments = [];

  const registerEmbedded = (key, content) => {
    if (!key || content === undefined || content === null) return;
    const norm = String(key).trim().replace(/\\/g, "/");
    standaloneAttachments.push({ key: norm, content });
    embeddedByKey.set(norm, content);
    if (norm.startsWith("/uploads/")) {
      embeddedByKey.set(norm.slice("/uploads/".length), content);
    } else if (!norm.startsWith("/")) {
      embeddedByKey.set(`/uploads/${norm}`, content);
    }
    embeddedByKey.set(path.posix.basename(norm), content);
  };

  const containerCandidates = [
    parsedData.attachments,
    data.attachments,
    parsedData.files,
    data.files,
    parsedData.uploads,
    data.uploads,
  ];

  for (const container of containerCandidates) {
    if (!container) continue;
    if (Array.isArray(container)) {
      for (const item of container) {
        if (!item || typeof item !== "object") continue;
        const key = item.url || item.path || item.relativePath || item.fichier || item.filename;
        const content = item.contentBase64 ?? item.base64 ?? item.data ?? item.content;
        registerEmbedded(key, content);
      }
    } else if (typeof container === "object") {
      for (const [key, val] of Object.entries(container)) {
        const content =
          val && typeof val === "object" && !Buffer.isBuffer(val)
            ? val.contentBase64 ?? val.base64 ?? val.data ?? val.content
            : val;
        registerEmbedded(key, content);
      }
    }
  }

  const createdFiles = [];
  const overwrittenBackups = [];
  const writtenPaths = new Set();
  const missingOnDisk = [];
  let restoredFilesCount = 0;
  let verifiedExistingCount = 0;

  const writePhysicalFile = (relPath, rawContent, contextLabel) => {
    const buffer = decodeAttachmentBuffer(rawContent, contextLabel);
    const targetFullPath = path.resolve(uploadsDir, relPath);
    const normalizedUploads = path.resolve(uploadsDir);
    if (
      targetFullPath !== normalizedUploads &&
      !targetFullPath.startsWith(normalizedUploads + path.sep)
    ) {
      throw new RestoreValidationError(
        `${contextLabel} : chemin cible hors du dossier uploads.`,
      );
    }

    const parentDir = path.dirname(targetFullPath);
    if (!fs.existsSync(/*turbopackIgnore: true*/ parentDir)) {
      fs.mkdirSync(/*turbopackIgnore: true*/ parentDir, { recursive: true });
    }

    if (!writtenPaths.has(targetFullPath)) {
      if (fs.existsSync(/*turbopackIgnore: true*/ targetFullPath)) {
        overwrittenBackups.push({
          fullPath: targetFullPath,
          previousBuffer: fs.readFileSync(/*turbopackIgnore: true*/ targetFullPath),
        });
      } else {
        createdFiles.push(targetFullPath);
      }
      writtenPaths.add(targetFullPath);
    }

    fs.writeFileSync(/*turbopackIgnore: true*/ targetFullPath, buffer);
    const stat = fs.statSync(/*turbopackIgnore: true*/ targetFullPath);
    if (!stat.isFile() || stat.size !== buffer.length) {
      throw new Error(`${contextLabel} : échec de vérification de l'écriture du fichier.`);
    }

    restoredFilesCount += 1;
    return `/uploads/${relPath.replace(/\\/g, "/")}`;
  };

  // Helper to resolve/restore a single record's file reference
  const processRecordAttachment = (
    modelName,
    record,
    rawItem,
    fieldName,
    defaultSubfolder,
    allowDataUrlDirectly,
  ) => {
    const fileRef = record[fieldName];
    const inlineContent =
      rawItem?.fileData ??
      rawItem?.contentBase64 ??
      rawItem?.base64 ??
      rawItem?.content ??
      rawItem?.logoData ??
      null;

    // 1. Inline data URL on Radio / BilanFile (or non-inline-dataURL model)
    if (
      typeof fileRef === "string" &&
      fileRef.startsWith("data:") &&
      !allowDataUrlDirectly
    ) {
      const mimeMatch = fileRef.match(/^data:([^;]+);base64,/);
      const ext = extensionFromMime(mimeMatch?.[1]);
      const generatedName = `${modelName.toLowerCase()}_${record.id ?? Date.now()}${ext}`;
      const relPath = normalizeUploadRelativePath(generatedName, defaultSubfolder);
      record[fieldName] = writePhysicalFile(
        relPath,
        fileRef,
        `${modelName}(id=${record.id ?? "?"})`,
      );
      return;
    }

    if (
      typeof fileRef === "string" &&
      (fileRef.startsWith("http://") ||
        fileRef.startsWith("https://") ||
        (allowDataUrlDirectly && fileRef.startsWith("data:")))
    ) {
      return;
    }

    // 2. Inline binary/base64 content attached to the record
    if (inlineContent) {
      const fallbackName =
        fileRef ||
        rawItem?.filename ||
        `${modelName.toLowerCase()}_${record.id ?? Date.now()}.bin`;
      const relPath = normalizeUploadRelativePath(fallbackName, defaultSubfolder);
      record[fieldName] = writePhysicalFile(
        relPath,
        inlineContent,
        `${modelName}(id=${record.id ?? "?"})`,
      );
      return;
    }

    if (!fileRef || typeof fileRef !== "string" || fileRef.trim() === "") {
      return;
    }

    // 3. Embedded content from backup attachments/files container
    const trimmedRef = fileRef.trim();
    const embeddedMatch =
      embeddedByKey.get(trimmedRef.replace(/\\/g, "/")) ??
      embeddedByKey.get(path.posix.basename(trimmedRef.replace(/\\/g, "/")));

    if (embeddedMatch) {
      const relPath = normalizeUploadRelativePath(trimmedRef, defaultSubfolder);
      record[fieldName] = writePhysicalFile(
        relPath,
        embeddedMatch,
        `${modelName}(id=${record.id ?? "?"})`,
      );
      return;
    }

    // 4. Verify existing file on disk & normalize reference to canonical /uploads/... URL
    const resolved = resolveUploadedFilePath(trimmedRef);
    if (resolved.exists) {
      verifiedExistingCount += 1;
      if (resolved.url) {
        record[fieldName] = resolved.url;
      }
    } else {
      missingOnDisk.push({
        model: modelName,
        id: record.id ?? null,
        fichier: trimmedRef,
        expectedPath: resolved.fullPath,
      });
    }
  };

  try {
    const rawRadios = Array.isArray(data.radios) ? data.radios : [];
    (preparedRecords.Radio || []).forEach((rec, i) => {
      processRecordAttachment("Radio", rec, rawRadios[i], "fichier", "radios", false);
    });

    const rawBilanFiles = Array.isArray(data.bilanFiles) ? data.bilanFiles : [];
    (preparedRecords.BilanFile || []).forEach((rec, i) => {
      processRecordAttachment("BilanFile", rec, rawBilanFiles[i], "fichier", "", false);
    });

    const rawCabinets = Array.isArray(data.cabinets) ? data.cabinets : [];
    (preparedRecords.Cabinet || []).forEach((rec, i) => {
      processRecordAttachment("Cabinet", rec, rawCabinets[i], "logo", "", true);
    });

    // Also restore any remaining standalone files from the attachments container
    for (const { key, content } of standaloneAttachments) {
      const relPath = normalizeUploadRelativePath(key, "");
      const targetFullPath = path.resolve(uploadsDir, relPath);
      if (!writtenPaths.has(targetFullPath)) {
        writePhysicalFile(relPath, content, `Attachment(${key})`);
      }
    }

    return {
      restoredFilesCount,
      verifiedExistingCount,
      missingOnDisk,
      writtenPaths: Array.from(writtenPaths),
      rollback: () => rollbackPhysicalFiles(createdFiles, overwrittenBackups),
    };
  } catch (err) {
    rollbackPhysicalFiles(createdFiles, overwrittenBackups);
    throw err;
  }
}

function rollbackPhysicalFiles(createdFiles, overwrittenBackups) {
  for (const filePath of createdFiles) {
    try {
      if (fs.existsSync(/*turbopackIgnore: true*/ filePath)) {
        fs.unlinkSync(/*turbopackIgnore: true*/ filePath);
      }
    } catch (err) {
      console.error(`[Restore] Failed to remove created file "${filePath}":`, err.message);
    }
  }

  for (const entry of overwrittenBackups) {
    try {
      fs.writeFileSync(/*turbopackIgnore: true*/ entry.fullPath, entry.previousBuffer);
    } catch (err) {
      console.error(
        `[Restore] Failed to restore previous file "${entry.fullPath}":`,
        err.message,
      );
    }
  }
}

/**
 * Strictly validate and normalize every record across all models before touching the DB.
 * Never silently skips malformed records or missing foreign keys.
 */
function validateAndPrepareRestoreData(data) {
  const hasVersementModel = hasModelDelegate(prisma, "Versement");
  const hasPaiementsArray = Array.isArray(data.paiements);
  const hasVersementsArray = Array.isArray(data.versements);

  if (!hasVersementModel && hasPaiementsArray && hasVersementsArray && data.versements.length > 0) {
    throw new RestoreValidationError(
      "Le schéma actuel utilise la table Paiement pour les versements ; impossible de restaurer simultanément data.paiements et data.versements non vides.",
    );
  }

  // Validate that any present model property is an array
  for (const modelName of ALL_MODELS) {
    const key = MODEL_META[modelName].dataKey;
    if (data[key] !== undefined && data[key] !== null && !Array.isArray(data[key])) {
      throw new RestoreValidationError(
        `Format invalide : "${key}" doit être un tableau.`,
      );
    }
  }

  const getRows = (modelName) => {
    if (modelName === "Paiement" && !hasVersementModel && !hasPaiementsArray && hasVersementsArray) {
      return data.versements;
    }
    const key = MODEL_META[modelName].dataKey;
    return Array.isArray(data[key]) ? data[key] : [];
  };

  const prepared = {};
  const idSets = {};
  for (const modelName of ALL_MODELS) {
    prepared[modelName] = [];
    idSets[modelName] = new Set();
  }

  const assertObj = (row, modelName, idx) => {
    if (!row || typeof row !== "object" || Array.isArray(row)) {
      throw new RestoreValidationError(
        `${modelName}[${idx}] : objet d'enregistrement invalide.`,
      );
    }
  };

  const extractOptionalId = (row, modelName, idx) => {
    if (row.id === undefined || row.id === null) return undefined;
    const id = parsePositiveInt(row.id, `${modelName}[${idx}].id`);
    assertUniqueId(idSets[modelName], id, modelName, idx);
    return id;
  };

  // 1. Cabinet
  getRows("Cabinet").forEach((c, idx) => {
    assertObj(c, "Cabinet", idx);
    const id = extractOptionalId(c, "Cabinet", idx);
    const createdAt = parseOptionalDate(c.createdAt, undefined, `Cabinet[${idx}].createdAt`);
    const updatedAt = parseOptionalDate(c.updatedAt, undefined, `Cabinet[${idx}].updatedAt`);
    prepared.Cabinet.push({
      ...(id !== undefined ? { id } : {}),
      title: parseOptionalString(c.title, "Cabinet Dentaire"),
      doctorName: parseOptionalString(c.doctorName, "Docteur") || "Docteur",
      doctorNameAr: parseOptionalString(c.doctorNameAr, "دكتور"),
      specialty: parseOptionalString(c.specialty, "Chirurgien Dentiste"),
      specialtyAr: parseOptionalString(c.specialtyAr, "جراحة و طب الأسنان"),
      cabinetName: parseOptionalString(c.cabinetName, "Cabinet Dentaire"),
      cabinetNameAr: parseOptionalString(c.cabinetNameAr, "عيادة طب الأسنان"),
      numOrdre: parseOptionalString(c.numOrdre, ""),
      prixConsultation: parseOptionalFloat(
        c.prixConsultation,
        2000,
        `Cabinet[${idx}].prixConsultation`,
      ),
      address: parseOptionalString(c.address, "Rue Frères KAFI logts 38, 1er étage"),
      addressAr: parseOptionalString(
        c.addressAr,
        "شارع الإخوة كافي عقار 38 الطابق الأول",
      ),
      city: parseOptionalString(c.city, "El-Harrouch SKIKDA"),
      cityAr: parseOptionalString(c.cityAr, "(بزاز لعلاوي) الحروش - سكيكدة"),
      phones: parseOptionalString(c.phones, "0652 76 89 72 / 0562 24 40 87"),
      logo: parseOptionalString(c.logo, "/uploads/image.PNG"),
      ...(createdAt ? { createdAt } : {}),
      ...(updatedAt ? { updatedAt } : {}),
    });
  });

  // 2. Medicament
  const medNames = new Set();
  getRows("Medicament").forEach((m, idx) => {
    assertObj(m, "Medicament", idx);
    const id = extractOptionalId(m, "Medicament", idx);
    const nom = parseRequiredString(m.nom, `Medicament[${idx}].nom`);
    assertUniqueValue(medNames, nom, "Medicament", "nom", idx);
    const createdAt = parseOptionalDate(m.createdAt, undefined, `Medicament[${idx}].createdAt`);
    prepared.Medicament.push({
      ...(id !== undefined ? { id } : {}),
      nom,
      ...(createdAt ? { createdAt } : {}),
    });
  });

  // 3. Bilan
  const bilanNames = new Set();
  getRows("Bilan").forEach((b, idx) => {
    assertObj(b, "Bilan", idx);
    const id = extractOptionalId(b, "Bilan", idx);
    const nom = parseRequiredString(b.nom, `Bilan[${idx}].nom`);
    assertUniqueValue(bilanNames, nom, "Bilan", "nom", idx);
    const createdAt = parseOptionalDate(b.createdAt, undefined, `Bilan[${idx}].createdAt`);
    prepared.Bilan.push({
      ...(id !== undefined ? { id } : {}),
      nom,
      ...(createdAt ? { createdAt } : {}),
    });
  });

  // 4. Vaccine
  const vaccineNames = new Set();
  getRows("Vaccine").forEach((v, idx) => {
    assertObj(v, "Vaccine", idx);
    const id = extractOptionalId(v, "Vaccine", idx);
    const name = parseRequiredString(v.name ?? v.nom, `Vaccine[${idx}].name`);
    assertUniqueValue(vaccineNames, name, "Vaccine", "name", idx);
    const createdAt = parseOptionalDate(v.createdAt, undefined, `Vaccine[${idx}].createdAt`);
    prepared.Vaccine.push({
      ...(id !== undefined ? { id } : {}),
      name,
      ...(createdAt ? { createdAt } : {}),
    });
  });

  // 5. JustificationType
  const jtNames = new Set();
  getRows("JustificationType").forEach((jt, idx) => {
    assertObj(jt, "JustificationType", idx);
    const id = extractOptionalId(jt, "JustificationType", idx);
    const nom = parseRequiredString(jt.nom, `JustificationType[${idx}].nom`);
    assertUniqueValue(jtNames, nom, "JustificationType", "nom", idx);
    if (jt.texte === undefined || jt.texte === null) {
      throw new RestoreValidationError(`JustificationType[${idx}].texte : champ requis.`);
    }
    const createdAt = parseOptionalDate(
      jt.createdAt,
      undefined,
      `JustificationType[${idx}].createdAt`,
    );
    prepared.JustificationType.push({
      ...(id !== undefined ? { id } : {}),
      nom,
      texte: String(jt.texte),
      ...(createdAt ? { createdAt } : {}),
    });
  });

  // 6. BilanType
  getRows("BilanType").forEach((bt, idx) => {
    assertObj(bt, "BilanType", idx);
    const id = extractOptionalId(bt, "BilanType", idx);
    const nom = parseRequiredString(bt.nom, `BilanType[${idx}].nom`);
    prepared.BilanType.push({
      ...(id !== undefined ? { id } : {}),
      nom,
    });
  });

  // 7. RecetteType
  getRows("RecetteType").forEach((rt, idx) => {
    assertObj(rt, "RecetteType", idx);
    const id = extractOptionalId(rt, "RecetteType", idx);
    const nom = parseRequiredString(rt.nom, `RecetteType[${idx}].nom`);
    prepared.RecetteType.push({
      ...(id !== undefined ? { id } : {}),
      nom,
    });
  });

  // 8. Depense
  getRows("Depense").forEach((d, idx) => {
    assertObj(d, "Depense", idx);
    const id = extractOptionalId(d, "Depense", idx);
    const montant = parseRequiredFloat(d.montant, `Depense[${idx}].montant`);
    const description = parseRequiredString(d.description, `Depense[${idx}].description`);
    const date = parseOptionalDate(d.date, undefined, `Depense[${idx}].date`);
    const createdAt = parseOptionalDate(d.createdAt, undefined, `Depense[${idx}].createdAt`);
    const updatedAt = parseOptionalDate(d.updatedAt, undefined, `Depense[${idx}].updatedAt`);
    prepared.Depense.push({
      ...(id !== undefined ? { id } : {}),
      montant,
      description,
      ...(date ? { date } : {}),
      ...(createdAt ? { createdAt } : {}),
      ...(updatedAt ? { updatedAt } : {}),
    });
  });

  // 9. Patient
  const patientNames = new Set();
  getRows("Patient").forEach((p, idx) => {
    assertObj(p, "Patient", idx);
    const id = extractOptionalId(p, "Patient", idx);
    const nom = parseRequiredString(p.nom, `Patient[${idx}].nom`);
    assertUniqueValue(patientNames, nom, "Patient", "nom", idx);
    const dateDeNaissance = parseRequiredDate(
      p.dateDeNaissance,
      `Patient[${idx}].dateDeNaissance`,
    );
    const sexe = parseRequiredString(p.sexe, `Patient[${idx}].sexe`);
    const groupeSanguin = p.groupeSanguin ?? null;
    if (groupeSanguin !== null && !VALID_BLOOD_GROUPS.has(groupeSanguin)) {
      throw new RestoreValidationError(
        `Patient[${idx}].groupeSanguin : valeur invalide ("${groupeSanguin}").`,
      );
    }
    const createdAt = parseOptionalDate(p.createdAt, undefined, `Patient[${idx}].createdAt`);
    prepared.Patient.push({
      ...(id !== undefined ? { id } : {}),
      nom,
      age: parseOptionalInt(p.age, `Patient[${idx}].age`),
      dateDeNaissance,
      sexe,
      telephone: parseOptionalString(p.telephone, null),
      adresse: parseOptionalString(p.adresse, null),
      antecedents: parseOptionalString(p.antecedents, null),
      groupeSanguin,
      ...(createdAt ? { createdAt } : {}),
    });
  });

  const assertParentExists = (parentModel, fkValue, childModel, idx, field) => {
    if (fkValue === null || fkValue === undefined) return;
    if (!idSets[parentModel].has(fkValue)) {
      throw new RestoreValidationError(
        `${childModel}[${idx}].${field} : référence introuvable vers ${parentModel}(id=${fkValue}).`,
      );
    }
  };

  // 10. BilanTypeItem
  getRows("BilanTypeItem").forEach((bti, idx) => {
    assertObj(bti, "BilanTypeItem", idx);
    const id = extractOptionalId(bti, "BilanTypeItem", idx);
    const bilanTypeId = parsePositiveInt(
      bti.bilanTypeId,
      `BilanTypeItem[${idx}].bilanTypeId`,
    );
    const bilanId = parsePositiveInt(bti.bilanId, `BilanTypeItem[${idx}].bilanId`);
    assertParentExists("BilanType", bilanTypeId, "BilanTypeItem", idx, "bilanTypeId");
    assertParentExists("Bilan", bilanId, "BilanTypeItem", idx, "bilanId");
    prepared.BilanTypeItem.push({
      ...(id !== undefined ? { id } : {}),
      bilanTypeId,
      bilanId,
      remarque: parseOptionalString(bti.remarque, null),
    });
  });

  // 11. RecetteTypeItem
  getRows("RecetteTypeItem").forEach((rti, idx) => {
    assertObj(rti, "RecetteTypeItem", idx);
    const id = extractOptionalId(rti, "RecetteTypeItem", idx);
    const recetteId = parsePositiveInt(rti.recetteId, `RecetteTypeItem[${idx}].recetteId`);
    const medicamentId = parsePositiveInt(
      rti.medicamentId,
      `RecetteTypeItem[${idx}].medicamentId`,
    );
    assertParentExists("RecetteType", recetteId, "RecetteTypeItem", idx, "recetteId");
    assertParentExists("Medicament", medicamentId, "RecetteTypeItem", idx, "medicamentId");
    prepared.RecetteTypeItem.push({
      ...(id !== undefined ? { id } : {}),
      recetteId,
      medicamentId,
      dosage: parseOptionalString(rti.dosage, null),
      frequence: parseOptionalString(rti.frequence, null),
      duree: parseOptionalString(rti.duree, null),
      quantite: parseOptionalInt(rti.quantite, `RecetteTypeItem[${idx}].quantite`),
    });
  });

  // 12. Traitement
  getRows("Traitement").forEach((t, idx) => {
    assertObj(t, "Traitement", idx);
    const id = extractOptionalId(t, "Traitement", idx);
    const patientId = parsePositiveInt(t.patientId, `Traitement[${idx}].patientId`);
    assertParentExists("Patient", patientId, "Traitement", idx, "patientId");
    const description = parseRequiredString(t.description, `Traitement[${idx}].description`);
    const statut = t.statut || "EN_COURS";
    if (!VALID_TRAITEMENT_STATUTS.has(statut)) {
      throw new RestoreValidationError(
        `Traitement[${idx}].statut : statut invalide ("${statut}").`,
      );
    }
    const createdAt = parseOptionalDate(t.createdAt, undefined, `Traitement[${idx}].createdAt`);
    const updatedAt = parseOptionalDate(t.updatedAt, undefined, `Traitement[${idx}].updatedAt`);
    prepared.Traitement.push({
      ...(id !== undefined ? { id } : {}),
      patientId,
      description,
      dent: parseOptionalString(t.dent, null),
      prixTotal: parseOptionalFloat(t.prixTotal, 0, `Traitement[${idx}].prixTotal`),
      statut,
      ...(createdAt ? { createdAt } : {}),
      ...(updatedAt ? { updatedAt } : {}),
    });
  });

  // 13. RendezVous
  getRows("RendezVous").forEach((rdv, idx) => {
    assertObj(rdv, "RendezVous", idx);
    const id = extractOptionalId(rdv, "RendezVous", idx);
    const date = parseRequiredDate(rdv.date, `RendezVous[${idx}].date`);
    const patientId = parseOptionalPositiveInt(rdv.patientId, `RendezVous[${idx}].patientId`);
    const traitementId = parseOptionalPositiveInt(
      rdv.traitementId,
      `RendezVous[${idx}].traitementId`,
    );
    assertParentExists("Patient", patientId, "RendezVous", idx, "patientId");
    assertParentExists("Traitement", traitementId, "RendezVous", idx, "traitementId");
    const createdAt = parseOptionalDate(
      rdv.createdAt,
      undefined,
      `RendezVous[${idx}].createdAt`,
    );
    prepared.RendezVous.push({
      ...(id !== undefined ? { id } : {}),
      date,
      createdByConsultationId: parseOptionalPositiveInt(rdv.createdByConsultationId, "RendezVous.createdByConsultationId"),
      description: parseOptionalString(rdv.description, null),
      note: parseOptionalString(rdv.note, null),
      patientId,
      traitementId,
      ...(createdAt ? { createdAt } : {}),
    });
  });

  // 14. Consultation
  getRows("Consultation").forEach((c, idx) => {
    assertObj(c, "Consultation", idx);
    const id = extractOptionalId(c, "Consultation", idx);
    const patientId = parsePositiveInt(c.patientId, `Consultation[${idx}].patientId`);
    const rendezVousId = parseOptionalPositiveInt(
      c.rendezVousId,
      `Consultation[${idx}].rendezVousId`,
    );
    assertParentExists("Patient", patientId, "Consultation", idx, "patientId");
    assertParentExists("RendezVous", rendezVousId, "Consultation", idx, "rendezVousId");
    const createdAt = parseOptionalDate(
      c.createdAt,
      undefined,
      `Consultation[${idx}].createdAt`,
    );
    prepared.Consultation.push({
      ...(id !== undefined ? { id } : {}),
      patientId,
      note: parseOptionalString(c.note, null),
      prix: parseOptionalFloat(c.prix, 0, `Consultation[${idx}].prix`),
      motifDeConsultation: parseOptionalString(c.motifDeConsultation, null),
      justification: parseOptionalString(c.justification, null),
      rendezVousId,
      ...(createdAt ? { createdAt } : {}),
    });
  });

  // 15. Ordonnance
  const ordConsultationIds = new Set();
  getRows("Ordonnance").forEach((o, idx) => {
    assertObj(o, "Ordonnance", idx);
    const id = extractOptionalId(o, "Ordonnance", idx);
    const patientId = parsePositiveInt(o.patientId, `Ordonnance[${idx}].patientId`);
    const consultationId = parsePositiveInt(
      o.consultationId,
      `Ordonnance[${idx}].consultationId`,
    );
    assertParentExists("Patient", patientId, "Ordonnance", idx, "patientId");
    assertParentExists("Consultation", consultationId, "Ordonnance", idx, "consultationId");
    assertUniqueValue(ordConsultationIds, consultationId, "Ordonnance", "consultationId", idx);
    const createdAt = parseOptionalDate(
      o.createdAt,
      undefined,
      `Ordonnance[${idx}].createdAt`,
    );
    prepared.Ordonnance.push({
      ...(id !== undefined ? { id } : {}),
      patientId,
      consultationId,
      ...(createdAt ? { createdAt } : {}),
    });
  });

  // 16. OrdonnanceItem
  getRows("OrdonnanceItem").forEach((oi, idx) => {
    assertObj(oi, "OrdonnanceItem", idx);
    const id = extractOptionalId(oi, "OrdonnanceItem", idx);
    const ordonnanceId = parsePositiveInt(
      oi.ordonnanceId,
      `OrdonnanceItem[${idx}].ordonnanceId`,
    );
    const medicamentId = parsePositiveInt(
      oi.medicamentId,
      `OrdonnanceItem[${idx}].medicamentId`,
    );
    assertParentExists("Ordonnance", ordonnanceId, "OrdonnanceItem", idx, "ordonnanceId");
    assertParentExists("Medicament", medicamentId, "OrdonnanceItem", idx, "medicamentId");
    prepared.OrdonnanceItem.push({
      ...(id !== undefined ? { id } : {}),
      ordonnanceId,
      medicamentId,
      dosage: parseOptionalString(oi.dosage, null),
      frequence: parseOptionalString(oi.frequence, null),
      duree: parseOptionalString(oi.duree, null),
      quantite: parseOptionalInt(oi.quantite, `OrdonnanceItem[${idx}].quantite`),
    });
  });

  // 17. BilanRecip
  const brConsultationIds = new Set();
  getRows("BilanRecip").forEach((br, idx) => {
    assertObj(br, "BilanRecip", idx);
    const id = extractOptionalId(br, "BilanRecip", idx);
    const patientId = parsePositiveInt(br.patientId, `BilanRecip[${idx}].patientId`);
    const consultationId = parsePositiveInt(
      br.consultationId,
      `BilanRecip[${idx}].consultationId`,
    );
    assertParentExists("Patient", patientId, "BilanRecip", idx, "patientId");
    assertParentExists("Consultation", consultationId, "BilanRecip", idx, "consultationId");
    assertUniqueValue(brConsultationIds, consultationId, "BilanRecip", "consultationId", idx);
    const createdAt = parseOptionalDate(
      br.createdAt,
      undefined,
      `BilanRecip[${idx}].createdAt`,
    );
    prepared.BilanRecip.push({
      ...(id !== undefined ? { id } : {}),
      patientId,
      consultationId,
      ...(createdAt ? { createdAt } : {}),
    });
  });

  // 18. BilanItem
  getRows("BilanItem").forEach((bi, idx) => {
    assertObj(bi, "BilanItem", idx);
    const id = extractOptionalId(bi, "BilanItem", idx);
    const bilanRecipId = parsePositiveInt(
      bi.bilanRecipId,
      `BilanItem[${idx}].bilanRecipId`,
    );
    const bilanId = parsePositiveInt(bi.bilanId, `BilanItem[${idx}].bilanId`);
    assertParentExists("BilanRecip", bilanRecipId, "BilanItem", idx, "bilanRecipId");
    assertParentExists("Bilan", bilanId, "BilanItem", idx, "bilanId");
    prepared.BilanItem.push({
      ...(id !== undefined ? { id } : {}),
      bilanRecipId,
      bilanId,
      resultat: parseOptionalString(bi.resultat, null),
      remarque: parseOptionalString(bi.remarque, null),
    });
  });

  // 19. Justification
  const justConsultationIds = new Set();
  getRows("Justification").forEach((j, idx) => {
    assertObj(j, "Justification", idx);
    const id = extractOptionalId(j, "Justification", idx);
    const patientId = parsePositiveInt(j.patientId, `Justification[${idx}].patientId`);
    const consultationId = parseOptionalPositiveInt(
      j.consultationId,
      `Justification[${idx}].consultationId`,
    );
    assertParentExists("Patient", patientId, "Justification", idx, "patientId");
    assertParentExists("Consultation", consultationId, "Justification", idx, "consultationId");
    if (consultationId !== null) {
      assertUniqueValue(
        justConsultationIds,
        consultationId,
        "Justification",
        "consultationId",
        idx,
      );
    }
    if (j.texte === undefined || j.texte === null) {
      throw new RestoreValidationError(`Justification[${idx}].texte : champ requis.`);
    }
    const createdAt = parseOptionalDate(
      j.createdAt,
      undefined,
      `Justification[${idx}].createdAt`,
    );
    prepared.Justification.push({
      ...(id !== undefined ? { id } : {}),
      patientId,
      consultationId,
      titre: parseOptionalString(j.titre, null),
      texte: String(j.texte),
      dateDebut: parseOptionalDate(j.dateDebut, null, `Justification[${idx}].dateDebut`),
      dateFin: parseOptionalDate(j.dateFin, null, `Justification[${idx}].dateFin`),
      duree: parseOptionalString(j.duree, null),
      ...(createdAt ? { createdAt } : {}),
    });
  });

  // 20. Vaccination
  getRows("Vaccination").forEach((v, idx) => {
    assertObj(v, "Vaccination", idx);
    const id = extractOptionalId(v, "Vaccination", idx);
    const patientId = parsePositiveInt(v.patientId, `Vaccination[${idx}].patientId`);
    const vaccineId = parsePositiveInt(v.vaccineId, `Vaccination[${idx}].vaccineId`);
    assertParentExists("Patient", patientId, "Vaccination", idx, "patientId");
    assertParentExists("Vaccine", vaccineId, "Vaccination", idx, "vaccineId");
    const dateGiven = parseRequiredDate(v.dateGiven, `Vaccination[${idx}].dateGiven`);
    const createdAt = parseOptionalDate(
      v.createdAt,
      undefined,
      `Vaccination[${idx}].createdAt`,
    );
    prepared.Vaccination.push({
      ...(id !== undefined ? { id } : {}),
      patientId,
      vaccineId,
      dateGiven,
      doseNumber: parseOptionalInt(v.doseNumber, `Vaccination[${idx}].doseNumber`),
      notes: parseOptionalString(v.notes, null),
      ...(createdAt ? { createdAt } : {}),
    });
  });

  // 21. Paiement (and optional Versement model if present in schema)
  const preparePaymentRows = (rows, modelName) => {
    rows.forEach((p, idx) => {
      assertObj(p, modelName, idx);
      const id = extractOptionalId(p, modelName, idx);
      const patientId = parsePositiveInt(p.patientId, `${modelName}[${idx}].patientId`);
      const consultationId = parseOptionalPositiveInt(
        p.consultationId,
        `${modelName}[${idx}].consultationId`,
      );
      const traitementId = parseOptionalPositiveInt(
        p.traitementId,
        `${modelName}[${idx}].traitementId`,
      );
      assertParentExists("Patient", patientId, modelName, idx, "patientId");
      assertParentExists("Consultation", consultationId, modelName, idx, "consultationId");
      assertParentExists("Traitement", traitementId, modelName, idx, "traitementId");
      const montant = parseRequiredFloat(p.montant, `${modelName}[${idx}].montant`);
      const date = parseOptionalDate(p.date, undefined, `${modelName}[${idx}].date`);
      const createdAt = parseOptionalDate(
        p.createdAt,
        undefined,
        `${modelName}[${idx}].createdAt`,
      );
      prepared[modelName].push({
        ...(id !== undefined ? { id } : {}),
        patientId,
        traitementId,
        consultationId,
        montant,
        ...(p.sessionConsultationId !== undefined && {
          sessionConsultationId: parseOptionalPositiveInt(p.sessionConsultationId, "Paiement.sessionConsultationId"),
        }),
        note: parseOptionalString(p.note, null),
        ...(date ? { date } : {}),
        ...(createdAt ? { createdAt } : {}),
      });
    });
  };

  preparePaymentRows(getRows("Paiement"), "Paiement");
  if (hasVersementModel) {
    preparePaymentRows(getRows("Versement"), "Versement");
  }

  // 22. Radio
  getRows("Radio").forEach((r, idx) => {
    assertObj(r, "Radio", idx);
    const id = extractOptionalId(r, "Radio", idx);
    const patientId = parseOptionalPositiveInt(r.patientId, `Radio[${idx}].patientId`);
    const consultationId = parseOptionalPositiveInt(
      r.consultationId,
      `Radio[${idx}].consultationId`,
    );
    assertParentExists("Patient", patientId, "Radio", idx, "patientId");
    assertParentExists("Consultation", consultationId, "Radio", idx, "consultationId");
    const createdAt = parseOptionalDate(r.createdAt, undefined, `Radio[${idx}].createdAt`);
    prepared.Radio.push({
      ...(id !== undefined ? { id } : {}),
      consultationId,
      patientId,
      description: parseOptionalString(r.description, null),
      fichier: parseOptionalString(r.fichier, null),
      ...(createdAt ? { createdAt } : {}),
    });
  });

  // 23. BilanFile
  getRows("BilanFile").forEach((bf, idx) => {
    assertObj(bf, "BilanFile", idx);
    const id = extractOptionalId(bf, "BilanFile", idx);
    const patientId = parseOptionalPositiveInt(bf.patientId, `BilanFile[${idx}].patientId`);
    const consultationId = parseOptionalPositiveInt(
      bf.consultationId,
      `BilanFile[${idx}].consultationId`,
    );
    assertParentExists("Patient", patientId, "BilanFile", idx, "patientId");
    assertParentExists("Consultation", consultationId, "BilanFile", idx, "consultationId");
    const createdAt = parseOptionalDate(
      bf.createdAt,
      undefined,
      `BilanFile[${idx}].createdAt`,
    );
    prepared.BilanFile.push({
      ...(id !== undefined ? { id } : {}),
      consultationId,
      patientId,
      type: parseOptionalString(bf.type, null),
      description: parseOptionalString(bf.description, null),
      fichier: parseOptionalString(bf.fichier, null),
      ...(createdAt ? { createdAt } : {}),
    });
  });

  // 24. ConsultationTraitement
  getRows("ConsultationTraitement").forEach((ct, idx) => {
    assertObj(ct, "ConsultationTraitement", idx);
    const id = extractOptionalId(ct, "ConsultationTraitement", idx);
    const consultationId = parsePositiveInt(
      ct.consultationId,
      `ConsultationTraitement[${idx}].consultationId`,
    );
    const traitementId = parsePositiveInt(
      ct.traitementId,
      `ConsultationTraitement[${idx}].traitementId`,
    );
    assertParentExists(
      "Consultation",
      consultationId,
      "ConsultationTraitement",
      idx,
      "consultationId",
    );
    assertParentExists(
      "Traitement",
      traitementId,
      "ConsultationTraitement",
      idx,
      "traitementId",
    );
    const createdAt = parseOptionalDate(
      ct.createdAt,
      undefined,
      `ConsultationTraitement[${idx}].createdAt`,
    );
    prepared.ConsultationTraitement.push({
      ...(id !== undefined ? { id } : {}),
      consultationId,
      traitementId,
      createdHere: ct.createdHere === true,
      acteRealise: parseOptionalString(ct.acteRealise, null),
      ...(createdAt ? { createdAt } : {}),
    });
  });

  const visits = new Map(prepared.Consultation.map(c => [c.id, c.patientId]));
  const links = new Set(prepared.ConsultationTraitement.map(ct => ct.consultationId + ":" + ct.traitementId));
  for (const row of prepared.RendezVous) {
    if (row.createdByConsultationId && visits.get(row.createdByConsultationId) !== row.patientId) {
      throw new RestoreValidationError("Rendez-vous incompatible avec la consultation");
    }
  }
  for (const p of prepared.Paiement) {
    // Older exports only have the generated session marker.
    if (p.sessionConsultationId === undefined && !p.consultationId && p.traitementId) {
      const match = p.note?.match(/^(?:Séance consultation #(\d+))$| \(Séance consultation #(\d+)\)$/);
      const id = Number(match?.[1] || match?.[2]);
      if (visits.get(id) === p.patientId && links.has(id + ":" + p.traitementId)) {
        p.sessionConsultationId = id;
      }
    }
    if (p.sessionConsultationId && visits.get(p.sessionConsultationId) !== p.patientId) {
      throw new RestoreValidationError("Versement incompatible avec la consultation");
    }
  }
  return prepared;
}

const RELATIONSHIP_CHECKS = [
  { model: "BilanTypeItem", fks: [["bilanTypeId", "BilanType"], ["bilanId", "Bilan"]] },
  { model: "RecetteTypeItem", fks: [["recetteId", "RecetteType"], ["medicamentId", "Medicament"]] },
  { model: "Traitement", fks: [["patientId", "Patient"]] },
  { model: "RendezVous", fks: [["patientId", "Patient"], ["traitementId", "Traitement"]] },
  { model: "Consultation", fks: [["patientId", "Patient"], ["rendezVousId", "RendezVous"]] },
  { model: "Ordonnance", fks: [["patientId", "Patient"], ["consultationId", "Consultation"]] },
  { model: "OrdonnanceItem", fks: [["ordonnanceId", "Ordonnance"], ["medicamentId", "Medicament"]] },
  { model: "BilanRecip", fks: [["patientId", "Patient"], ["consultationId", "Consultation"]] },
  { model: "BilanItem", fks: [["bilanRecipId", "BilanRecip"], ["bilanId", "Bilan"]] },
  { model: "Justification", fks: [["patientId", "Patient"], ["consultationId", "Consultation"]] },
  { model: "Vaccination", fks: [["patientId", "Patient"], ["vaccineId", "Vaccine"]] },
  { model: "Paiement", fks: [["patientId", "Patient"], ["consultationId", "Consultation"], ["traitementId", "Traitement"]] },
  { model: "Versement", fks: [["patientId", "Patient"], ["consultationId", "Consultation"], ["traitementId", "Traitement"]] },
  { model: "Radio", fks: [["patientId", "Patient"], ["consultationId", "Consultation"]] },
  { model: "BilanFile", fks: [["patientId", "Patient"], ["consultationId", "Consultation"]] },
  { model: "ConsultationTraitement", fks: [["consultationId", "Consultation"], ["traitementId", "Traitement"]] },
];

/**
 * Verify restored record counts, preserved IDs, and foreign-key integrity
 * inside the active transaction before committing.
 */
async function verifyRestoredDatabase(tx, preparedRecords) {
  const actualIdSets = {};
  const counts = {};

  for (const modelName of ALL_MODELS) {
    if (!hasModelDelegate(tx, modelName)) continue;
    const delegate = MODEL_META[modelName].delegate;
    const rows = await tx[delegate].findMany({ select: { id: true } });
    const expectedCount = preparedRecords[modelName].length;

    if (rows.length !== expectedCount) {
      throw new Error(
        `Vérification échouée pour ${modelName} : ${rows.length} enregistrement(s) trouvé(s), ${expectedCount} attendu(s).`,
      );
    }

    const dbIdSet = new Set(rows.map((r) => r.id));
    for (const expected of preparedRecords[modelName]) {
      if (expected.id !== undefined && !dbIdSet.has(expected.id)) {
        throw new Error(
          `Vérification échouée pour ${modelName} : ID original manquant (${expected.id}).`,
        );
      }
    }

    actualIdSets[modelName] = dbIdSet;
    counts[modelName] = rows.length;
  }

  for (const check of RELATIONSHIP_CHECKS) {
    if (!hasModelDelegate(tx, check.model)) continue;
    const delegate = MODEL_META[check.model].delegate;
    const selectObj = { id: true };
    for (const [fkField] of check.fks) {
      selectObj[fkField] = true;
    }

    const rows = await tx[delegate].findMany({ select: selectObj });
    for (const row of rows) {
      for (const [fkField, parentModel] of check.fks) {
        const fkVal = row[fkField];
        if (fkVal !== null && fkVal !== undefined && !actualIdSets[parentModel]?.has(fkVal)) {
          throw new Error(
            `Intégrité relationnelle violée : ${check.model}(id=${row.id}).${fkField}=${fkVal} introuvable dans ${parentModel}.`,
          );
        }
      }
    }
  }

  return counts;
}

export async function POST(req) {
  let attachmentContext = null;

  try {
    let rawPayload = null;
    let password = null;

    const contentType = req.headers.get("content-type") || "";

    if (contentType.includes("multipart/form-data")) {
      const formData = await req.formData();
      let file =
        formData.get("file") ||
        formData.get("backupFile") ||
        formData.get("backup") ||
        formData.get("database");

      if (!file) {
        for (const [, value] of formData.entries()) {
          if (value && typeof value === "object" && typeof value.text === "function") {
            file = value;
            break;
          }
        }
      }

      password = formData.get("password") || null;

      if (!file) {
        return NextResponse.json(
          { error: "Aucun fichier de sauvegarde fourni." },
          { status: 400 },
        );
      }

      const textContent = await file.text();
      try {
        rawPayload = JSON.parse(textContent);
      } catch {
        return NextResponse.json(
          { error: "Le fichier sélectionné n'est pas un JSON valide ou est corrompu." },
          { status: 400 },
        );
      }
    } else {
      const body = await req.json();
      if (body && body.envelope) {
        rawPayload = body.envelope;
        password = body.password;
      } else if (body && body.file) {
        rawPayload = typeof body.file === "string" ? JSON.parse(body.file) : body.file;
        password = body.password;
      } else {
        rawPayload = body;
        password = body?.password;
      }
    }

    if (!rawPayload || typeof rawPayload !== "object") {
      return NextResponse.json(
        { error: "Données de sauvegarde invalides ou vides." },
        { status: 400 },
      );
    }

    let parsedData = rawPayload;

    if (rawPayload.format === "CABINET_SECURE_BACKUP") {
      try {
        parsedData = decryptBackup(rawPayload, password, "dentaire");
      } catch (decryptErr) {
        return NextResponse.json(
          { error: decryptErr.message || "Échec du déchiffrement de la sauvegarde." },
          { status: 400 },
        );
      }
    } else if (rawPayload.app && rawPayload.app !== "dentaire") {
      return NextResponse.json(
        {
          error: `Ce fichier de sauvegarde provient d'une autre application (${rawPayload.app}) et ne peut pas être restauré ici.`,
        },
        { status: 400 },
      );
    }

    const data = parsedData.data || parsedData;
    if (!data || typeof data !== "object" || Array.isArray(data)) {
      return NextResponse.json(
        { error: "Structure de données de sauvegarde invalide." },
        { status: 400 },
      );
    }

    const hasRecognizedCollection = ALL_MODELS.some((modelName) =>
      Array.isArray(data[MODEL_META[modelName].dataKey]),
    );
    if (!hasRecognizedCollection) {
      return NextResponse.json(
        { error: "La sauvegarde ne contient aucune collection de base de données reconnue." },
        { status: 400 },
      );
    }

    // 1. Validate all backup records, IDs, required fields, and FK relationships upfront
    const preparedRecords = validateAndPrepareRestoreData(data);

    // 2. Create mandatory automatic pre-restore backup before touching disk or DB
    const preRestoreBackupPath = await createAutomaticPreRestoreBackup();

    // 3. Restore/normalize physical attachments (Radio, BilanFile, Cabinet.logo)
    attachmentContext = prepareAndRestorePhysicalAttachments(
      parsedData,
      data,
      preparedRecords,
    );

    // 4. Detect DB provider outside transaction so sequence sync cannot abort PostgreSQL tx
    const dbProvider = await detectDatabaseProvider(prisma);

    // 5. Execute full atomic restore (delete in reverse FK order -> create in FK order -> verify -> sync sequences)
    const verifiedCounts = await prisma.$transaction(
      async (tx) => {
        // 5a. Delete all existing records in reverse FK dependency order
        for (const modelName of DELETION_ORDER) {
          if (!hasModelDelegate(tx, modelName)) continue;
          const delegate = MODEL_META[modelName].delegate;
          await tx[delegate].deleteMany({});
        }

        // 5b. Restore backup records in parent-to-child dependency order using create (preserving IDs)
        const appointmentOrigins = [];
        for (const modelName of INSERTION_ORDER) {
          if (!hasModelDelegate(tx, modelName)) continue;
          const delegate = MODEL_META[modelName].delegate;
          const rows = preparedRecords[modelName];
          for (const rowData of rows) {
            // Appointments are inserted before consultations. Link their origins afterwards.
            if (modelName === "RendezVous" && rowData.createdByConsultationId) {
              const { createdByConsultationId, ...data } = rowData;
              const { id } = await tx.rendezVous.create({ data });
              appointmentOrigins.push({ id, createdByConsultationId });
            } else {
              await tx[delegate].create({ data: rowData });
            }
          }
        }

        for (const { id, createdByConsultationId } of appointmentOrigins) {
          await tx.rendezVous.update({ where: { id }, data: { createdByConsultationId } });
        }

        // 5c. Verify counts, preserved IDs, and relationship integrity before commit
        const counts = await verifyRestoredDatabase(tx, preparedRecords);

        // 5d. Verify all written physical attachment files exist on disk
        for (const filePath of attachmentContext.writtenPaths) {
          if (!fs.existsSync(/*turbopackIgnore: true*/ filePath)) {
            throw new Error(`Fichier pièce jointe restauré introuvable sur le disque : ${filePath}`);
          }
        }

        // 5e. Synchronize PostgreSQL / SQLite auto-increment sequences
        await syncAutoIncrementSequences(tx, dbProvider);

        return counts;
      },
      {
        maxWait: 10000,
        timeout: 120000,
      },
    );

    const summary = {
      patients: verifiedCounts.Patient ?? preparedRecords.Patient.length,
      consultations: verifiedCounts.Consultation ?? preparedRecords.Consultation.length,
      traitements: verifiedCounts.Traitement ?? preparedRecords.Traitement.length,
      paiements: verifiedCounts.Paiement ?? preparedRecords.Paiement.length,
      rendezVous: verifiedCounts.RendezVous ?? preparedRecords.RendezVous.length,
      ordonnances: verifiedCounts.Ordonnance ?? preparedRecords.Ordonnance.length,
      medicaments: verifiedCounts.Medicament ?? preparedRecords.Medicament.length,
      depenses: verifiedCounts.Depense ?? preparedRecords.Depense.length,
    };

    return NextResponse.json({
      success: true,
      message: "Base de données restaurée intégralement avec succès.",
      summary,
      verifiedCounts,
      preRestoreBackupPath,
      attachments: {
        restoredFilesCount: attachmentContext.restoredFilesCount,
        verifiedExistingCount: attachmentContext.verifiedExistingCount,
        missingOnDiskCount: attachmentContext.missingOnDisk.length,
        missingOnDisk: attachmentContext.missingOnDisk,
      },
    });
  } catch (error) {
    // Rollback any physical file writes if DB transaction or validation failed
    if (attachmentContext && typeof attachmentContext.rollback === "function") {
      attachmentContext.rollback();
    }

    if (error instanceof RestoreValidationError) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    console.error("[Restore API Error]:", error);
    return NextResponse.json(
      {
        error:
          "Échec de la restauration de la base de données: " +
          (error.message || "Erreur interne"),
      },
      { status: 500 },
    );
  }
}
