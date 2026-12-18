import { createHash, randomBytes } from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { getStore, type Store } from "@netlify/blobs";
import { Pool, type PoolClient } from "pg";
import { PRICING_RULES } from "./trip-data";

export type RegistrationStatus = "pending" | "verified" | "rejected";
export type PricingTier = "early_bird" | "regular";
export type PersistenceMode =
  | "postgres"
  | "netlify_blobs"
  | "sqlite"
  | "ephemeral_json";

export interface PricingStatus {
  originalPrice: number;
  earlyBirdPrice: number;
  regularOfferPrice: number;
  earlyBirdLimit: number;
  confirmedSlots: number;
  earlyBirdRemaining: number;
  isEarlyBirdActive: boolean;
  currentUnitPrice: number;
  saveAmount: number;
  activeTier: PricingTier;
  pendingCount: number;
}

export interface RegistrationPublicRecord {
  id: string;
  registrationCode: string;
  fullName: string;
  email: string;
  phone: string;
  studentRegNo: string;
  participants: number;
  pricingTier: PricingTier;
  lockedUnitPrice: number;
  totalAmount: number;
  utrNumber: string;
  referralSource: string;
  status: RegistrationStatus;
  rejectionReason: string | null;
  ticketCode: string | null;
  driveFileUrl: string | null;
  sheetRowSynced: boolean;
  verifiedBy: string | null;
  verifiedAt: string | null;
  createdAt: string;
}

interface StoredMetaRow {
  id: string;
  registration_code: string;
  full_name: string;
  email: string;
  phone: string;
  student_reg_no: string;
  participants: number;
  pricing_tier: PricingTier;
  locked_unit_price: number;
  total_amount: number;
  utr_number: string;
  referral_source?: string;
  screenshot_sha256: string;
  drive_file_url: string | null;
  sheet_row_synced: boolean | number;
  status: RegistrationStatus;
  rejection_reason: string | null;
  ticket_code: string | null;
  verified_by: string | null;
  verified_at: string | null;
  created_at: string;
}

interface StoredRow extends StoredMetaRow {
  screenshot_mime: string;
  screenshot_base64: string;
}

export class DbAppError extends Error {
  statusCode: number;
  code: string;

  constructor(code: string, statusCode: number, message: string) {
    super(message);
    this.code = code;
    this.statusCode = statusCode;
  }
}

function generateCode(prefix: string): string {
  const token = randomBytes(3).toString("hex").toUpperCase();
  return `${prefix}-${token}`;
}

function computePricingFromSlots(confirmedSlots: number, pendingCount: number): PricingStatus {
  const isEarlyBirdActive = confirmedSlots < PRICING_RULES.earlyBirdLimit;
  const currentUnitPrice = isEarlyBirdActive
    ? PRICING_RULES.earlyBirdPrice
    : PRICING_RULES.regularOfferPrice;
  const earlyBirdRemaining = Math.max(0, PRICING_RULES.earlyBirdLimit - confirmedSlots);

  return {
    originalPrice: PRICING_RULES.originalPrice,
    earlyBirdPrice: PRICING_RULES.earlyBirdPrice,
    regularOfferPrice: PRICING_RULES.regularOfferPrice,
    earlyBirdLimit: PRICING_RULES.earlyBirdLimit,
    confirmedSlots,
    earlyBirdRemaining,
    isEarlyBirdActive,
    currentUnitPrice,
    saveAmount: PRICING_RULES.originalPrice - currentUnitPrice,
    activeTier: isEarlyBirdActive ? "early_bird" : "regular",
    pendingCount,
  };
}

// ---------------------------------------------------------------------------
// Driver Detection (checked dynamically inside request scope):
// 1. PostgreSQL if DATABASE_URL is set
// 2. Netlify Blobs (@netlify/blobs) when running on Netlify (zero-config!)
// 3. Built-in node:sqlite in writable ./data (local/VPS)
// 4. Pure-JS JSON fallback in os.tmpdir()
// ---------------------------------------------------------------------------
const usePostgres = Boolean(process.env.DATABASE_URL?.trim());
const isServerless = Boolean(
  process.env.NETLIFY ||
    process.env.VERCEL ||
    process.env.AWS_LAMBDA_FUNCTION_NAME
);

const BLOB_INDEX_KEY = "registrations/index";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type SqliteDb = any;

declare global {
  // eslint-disable-next-line no-var
  var __safarnamaSqlite: SqliteDb | undefined;
  // eslint-disable-next-line no-var
  var __safarnamaSqliteUnavailable: boolean | undefined;
  // eslint-disable-next-line no-var
  var __safarnamaJsonRows: StoredRow[] | undefined;
  // eslint-disable-next-line no-var
  var __safarnamaPgPool: Pool | undefined;
  // eslint-disable-next-line no-var
  var __safarnamaPgReady: Promise<void> | undefined;
}

function boundedFetch(
  input: RequestInfo | URL,
  init?: RequestInit
): Promise<Response> {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 3500);
  return fetch(input, {
    ...init,
    signal: init?.signal ?? controller.signal,
  }).finally(() => clearTimeout(timeoutId));
}

function tryGetNetlifyStore(): Store | null {
  try {
    return getStore({
      name: "safarnama",
      fetch: boundedFetch as typeof fetch,
    });
  } catch {
    return null;
  }
}

function resolveWritableDataDir(): string {
  const candidates = isServerless
    ? [path.join(os.tmpdir(), "safarnama-data")]
    : [path.join(process.cwd(), "data"), path.join(os.tmpdir(), "safarnama-data")];

  for (const dir of candidates) {
    try {
      fs.mkdirSync(dir, { recursive: true });
      const probe = path.join(dir, ".write-probe");
      fs.writeFileSync(probe, "1");
      fs.unlinkSync(probe);
      return dir;
    } catch {
      // try next candidate
    }
  }
  return os.tmpdir();
}

function getSqliteDb(): SqliteDb | null {
  if (globalThis.__safarnamaSqliteUnavailable) return null;
  if (globalThis.__safarnamaSqlite) return globalThis.__safarnamaSqlite;

  try {
    const proc = process as unknown as {
      getBuiltinModule?: (name: string) => { DatabaseSync: new (p: string) => SqliteDb } | undefined;
    };
    let sqliteMod = proc.getBuiltinModule?.("node:sqlite");
    if (!sqliteMod) {
      try {
        // eslint-disable-next-line no-eval
        sqliteMod = eval("require")("node:sqlite");
      } catch {
        sqliteMod = undefined;
      }
    }

    if (!sqliteMod?.DatabaseSync) {
      globalThis.__safarnamaSqliteUnavailable = true;
      return null;
    }

    const dataDir = resolveWritableDataDir();
    const dbPath = path.join(dataDir, "safarnama.db");
    const db = new sqliteMod.DatabaseSync(dbPath);
    db.exec(`
      PRAGMA journal_mode = WAL;
      PRAGMA busy_timeout = 5000;
      CREATE TABLE IF NOT EXISTS registrations (
        id TEXT PRIMARY KEY,
        registration_code TEXT NOT NULL UNIQUE,
        full_name TEXT NOT NULL,
        email TEXT NOT NULL,
        phone TEXT NOT NULL,
        student_reg_no TEXT NOT NULL,
        participants INTEGER NOT NULL,
        pricing_tier TEXT NOT NULL,
        locked_unit_price INTEGER NOT NULL,
        total_amount INTEGER NOT NULL,
        utr_number TEXT NOT NULL UNIQUE,
        referral_source TEXT NOT NULL DEFAULT '',
        screenshot_mime TEXT NOT NULL,
        screenshot_base64 TEXT NOT NULL,
        screenshot_sha256 TEXT NOT NULL,
        drive_file_url TEXT,
        sheet_row_synced INTEGER NOT NULL DEFAULT 0,
        status TEXT NOT NULL DEFAULT 'pending',
        rejection_reason TEXT,
        ticket_code TEXT UNIQUE,
        verified_by TEXT,
        verified_at TEXT,
        created_at TEXT NOT NULL
      );
      CREATE INDEX IF NOT EXISTS idx_reg_status ON registrations(status);
      CREATE INDEX IF NOT EXISTS idx_reg_sha ON registrations(screenshot_sha256);
    `);

    // Migrate existing SQLite databases that predate referral_source
    const cols = db.prepare("PRAGMA table_info(registrations)").all() as { name?: string }[];
    if (!cols.some((c) => c.name === "referral_source")) {
      db.exec("ALTER TABLE registrations ADD COLUMN referral_source TEXT NOT NULL DEFAULT ''");
    }

    globalThis.__safarnamaSqlite = db;
    return db;
  } catch (err) {
    console.warn("[DB] Falling back from node:sqlite:", err);
    globalThis.__safarnamaSqliteUnavailable = true;
    return null;
  }
}

function getJsonStorePath(): string {
  return path.join(resolveWritableDataDir(), "registrations.json");
}

function readJsonRows(): StoredRow[] {
  if (globalThis.__safarnamaJsonRows) return globalThis.__safarnamaJsonRows;
  try {
    const file = getJsonStorePath();
    if (fs.existsSync(file)) {
      const parsed = JSON.parse(fs.readFileSync(file, "utf8"));
      if (Array.isArray(parsed)) {
        globalThis.__safarnamaJsonRows = parsed;
        return parsed;
      }
    }
  } catch {
    // fallback to memory
  }
  globalThis.__safarnamaJsonRows = [];
  return globalThis.__safarnamaJsonRows;
}

function writeJsonRows(rows: StoredRow[]): void {
  globalThis.__safarnamaJsonRows = rows;
  try {
    fs.writeFileSync(getJsonStorePath(), JSON.stringify(rows));
  } catch {
    // keep in memory if filesystem unavailable
  }
}

export function getPersistenceMode(): PersistenceMode {
  if (usePostgres) return "postgres";
  if (tryGetNetlifyStore()) return "netlify_blobs";
  if (getSqliteDb()) return "sqlite";
  return "ephemeral_json";
}

// ---------------------------------------------------------------------------
// Netlify Blobs Atomic Index Helpers (ETag Optimistic Concurrency)
// ---------------------------------------------------------------------------
async function blobsReadIndex(
  store: Store
): Promise<{ rows: StoredMetaRow[]; etag?: string }> {
  let res: { data: unknown; etag?: string } | null = null;
  try {
    res = await store.getWithMetadata(BLOB_INDEX_KEY, {
      type: "json",
      consistency: "strong",
    });
  } catch (err) {
    if (err instanceof Error && err.name === "BlobsConsistencyError") {
      res = await store.getWithMetadata(BLOB_INDEX_KEY, {
        type: "json",
        consistency: "eventual",
      });
    } else {
      throw err;
    }
  }
  if (!res || !Array.isArray(res.data)) {
    return { rows: [], etag: res?.etag };
  }
  return { rows: res.data as StoredMetaRow[], etag: res.etag };
}

async function blobsMutateIndex<T>(
  store: Store,
  mutator: (rows: StoredMetaRow[]) => { nextRows: StoredMetaRow[]; result: T }
): Promise<T> {
  for (let attempt = 0; attempt < 6; attempt++) {
    const { rows, etag } = await blobsReadIndex(store);
    const { nextRows, result } = mutator([...rows]);
    const writeRes = await store.setJSON(
      BLOB_INDEX_KEY,
      nextRows,
      etag ? { onlyIfMatch: etag } : { onlyIfNew: true }
    );
    if (writeRes.modified) {
      return result;
    }
  }
  throw new DbAppError(
    "CONCURRENCY_CONFLICT",
    409,
    "Server is busy processing concurrent registrations. Please try again."
  );
}

async function getPgPool(): Promise<Pool> {
  if (!globalThis.__safarnamaPgPool) {
    globalThis.__safarnamaPgPool = new Pool({
      connectionString: process.env.DATABASE_URL,
      ssl:
        process.env.DATABASE_URL?.includes("localhost") ||
        process.env.DATABASE_URL?.includes("127.0.0.1")
          ? false
          : { rejectUnauthorized: false },
    });
  }

  if (!globalThis.__safarnamaPgReady) {
    globalThis.__safarnamaPgReady = (async () => {
      await globalThis.__safarnamaPgPool!.query(`
        CREATE TABLE IF NOT EXISTS registrations (
          id TEXT PRIMARY KEY,
          registration_code TEXT NOT NULL UNIQUE,
          full_name TEXT NOT NULL,
          email TEXT NOT NULL,
          phone TEXT NOT NULL,
          student_reg_no TEXT NOT NULL,
          participants INTEGER NOT NULL,
          pricing_tier TEXT NOT NULL,
          locked_unit_price INTEGER NOT NULL,
          total_amount INTEGER NOT NULL,
          utr_number TEXT NOT NULL UNIQUE,
          referral_source TEXT NOT NULL DEFAULT '',
          screenshot_mime TEXT NOT NULL,
          screenshot_base64 TEXT NOT NULL,
          screenshot_sha256 TEXT NOT NULL,
          drive_file_url TEXT,
          sheet_row_synced BOOLEAN NOT NULL DEFAULT FALSE,
          status TEXT NOT NULL DEFAULT 'pending',
          rejection_reason TEXT,
          ticket_code TEXT UNIQUE,
          verified_by TEXT,
          verified_at TEXT,
          created_at TEXT NOT NULL
        );
        ALTER TABLE registrations ADD COLUMN IF NOT EXISTS referral_source TEXT NOT NULL DEFAULT '';
        CREATE INDEX IF NOT EXISTS idx_reg_status ON registrations(status);
        CREATE INDEX IF NOT EXISTS idx_reg_sha ON registrations(screenshot_sha256);
      `);
    })();
  }

  await globalThis.__safarnamaPgReady;
  return globalThis.__safarnamaPgPool;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function mapRow(row: any): RegistrationPublicRecord {
  return {
    id: String(row.id),
    registrationCode: String(row.registration_code),
    fullName: String(row.full_name),
    email: String(row.email),
    phone: String(row.phone),
    studentRegNo: String(row.student_reg_no),
    participants: Number(row.participants),
    pricingTier: row.pricing_tier as PricingTier,
    lockedUnitPrice: Number(row.locked_unit_price),
    totalAmount: Number(row.total_amount),
    utrNumber: String(row.utr_number),
    referralSource: row.referral_source ? String(row.referral_source) : "",
    status: row.status as RegistrationStatus,
    rejectionReason: row.rejection_reason ? String(row.rejection_reason) : null,
    ticketCode: row.ticket_code ? String(row.ticket_code) : null,
    driveFileUrl: row.drive_file_url ? String(row.drive_file_url) : null,
    sheetRowSynced: Boolean(row.sheet_row_synced),
    verifiedBy: row.verified_by ? String(row.verified_by) : null,
    verifiedAt: row.verified_at ? String(row.verified_at) : null,
    createdAt: String(row.created_at),
  };
}

// ---------------------------------------------------------------------------
// Public API Operations
// ---------------------------------------------------------------------------

export async function getPricingStatus(): Promise<PricingStatus> {
  if (usePostgres) {
    const pool = await getPgPool();
    const res = await pool.query(`
      SELECT
        COALESCE(SUM(CASE WHEN status = 'verified' THEN participants ELSE 0 END), 0) AS confirmed_slots,
        COALESCE(COUNT(CASE WHEN status = 'pending' THEN 1 END), 0) AS pending_count
      FROM registrations
    `);
    return computePricingFromSlots(
      Number(res.rows[0]?.confirmed_slots ?? 0),
      Number(res.rows[0]?.pending_count ?? 0)
    );
  }

  const blobStore = tryGetNetlifyStore();
  if (blobStore) {
    const { rows } = await blobsReadIndex(blobStore);
    const confirmedSlots = rows
      .filter((r) => r.status === "verified")
      .reduce((sum, r) => sum + Number(r.participants), 0);
    const pendingCount = rows.filter((r) => r.status === "pending").length;
    return computePricingFromSlots(confirmedSlots, pendingCount);
  }

  const db = getSqliteDb();
  if (db) {
    const row = db
      .prepare(
        `SELECT
          COALESCE(SUM(CASE WHEN status = 'verified' THEN participants ELSE 0 END), 0) AS confirmed_slots,
          COALESCE(COUNT(CASE WHEN status = 'pending' THEN 1 END), 0) AS pending_count
         FROM registrations`
      )
      .get();
    return computePricingFromSlots(
      Number(row?.confirmed_slots ?? 0),
      Number(row?.pending_count ?? 0)
    );
  }

  const rows = readJsonRows();
  const confirmedSlots = rows
    .filter((r) => r.status === "verified")
    .reduce((sum, r) => sum + Number(r.participants), 0);
  const pendingCount = rows.filter((r) => r.status === "pending").length;
  return computePricingFromSlots(confirmedSlots, pendingCount);
}

export interface CreateRegistrationInput {
  fullName: string;
  email: string;
  phone: string;
  studentRegNo: string;
  participants: number;
  utrNumber: string;
  referralSource: string;
  screenshotMime: string;
  screenshotBuffer: Buffer;
}

export async function createRegistration(
  input: CreateRegistrationInput
): Promise<RegistrationPublicRecord> {
  const id = randomBytes(16).toString("hex");
  const registrationCode = generateCode("SN-MAN");
  const screenshotSha256 = createHash("sha256").update(input.screenshotBuffer).digest("hex");
  const screenshotBase64 = input.screenshotBuffer.toString("base64");
  const createdAt = new Date().toISOString();

  if (usePostgres) {
    const pool = await getPgPool();
    const client: PoolClient = await pool.connect();
    try {
      await client.query("BEGIN");
      await client.query("SELECT pg_advisory_xact_lock(742026)");

      const dupUtr = await client.query(
        "SELECT id FROM registrations WHERE utr_number = $1 LIMIT 1",
        [input.utrNumber]
      );
      if (dupUtr.rowCount && dupUtr.rowCount > 0) {
        throw new DbAppError(
          "DUPLICATE_UTR",
          409,
          "This Transaction ID / UTR has already been submitted."
        );
      }

      const dupImg = await client.query(
        "SELECT id FROM registrations WHERE screenshot_sha256 = $1 AND status != 'rejected' LIMIT 1",
        [screenshotSha256]
      );
      if (dupImg.rowCount && dupImg.rowCount > 0) {
        throw new DbAppError(
          "DUPLICATE_SCREENSHOT",
          409,
          "This payment screenshot has already been used for another active registration."
        );
      }

      const slotRes = await client.query(
        "SELECT COALESCE(SUM(participants), 0) AS confirmed_slots FROM registrations WHERE status = 'verified'"
      );
      const confirmedSlots = Number(slotRes.rows[0]?.confirmed_slots ?? 0);
      const isEarlyBird = confirmedSlots < PRICING_RULES.earlyBirdLimit;
      const pricingTier: PricingTier = isEarlyBird ? "early_bird" : "regular";
      const lockedUnitPrice = isEarlyBird
        ? PRICING_RULES.earlyBirdPrice
        : PRICING_RULES.regularOfferPrice;
      const totalAmount = input.participants * lockedUnitPrice;

      const inserted = await client.query(
        `INSERT INTO registrations (
          id, registration_code, full_name, email, phone, student_reg_no,
          participants, pricing_tier, locked_unit_price, total_amount,
          utr_number, referral_source, screenshot_mime, screenshot_base64, screenshot_sha256,
          status, created_at
        ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,'pending',$16)
        RETURNING id, registration_code, full_name, email, phone, student_reg_no,
          participants, pricing_tier, locked_unit_price, total_amount,
          utr_number, referral_source, drive_file_url, sheet_row_synced, status,
          rejection_reason, ticket_code, verified_by, verified_at, created_at`,
        [
          id,
          registrationCode,
          input.fullName,
          input.email,
          input.phone,
          input.studentRegNo,
          input.participants,
          pricingTier,
          lockedUnitPrice,
          totalAmount,
          input.utrNumber,
          input.referralSource,
          input.screenshotMime,
          screenshotBase64,
          screenshotSha256,
          createdAt,
        ]
      );

      await client.query("COMMIT");
      return mapRow(inserted.rows[0]);
    } catch (err) {
      await client.query("ROLLBACK").catch(() => undefined);
      throw err;
    } finally {
      client.release();
    }
  }

  const blobStore = tryGetNetlifyStore();
  if (blobStore) {
    // Store screenshot blob first so it's ready as soon as index commits
    await blobStore.setJSON(`screenshots/${id}`, {
      mime: input.screenshotMime,
      base64: screenshotBase64,
    });

    try {
      return await blobsMutateIndex(blobStore, (rows) => {
        if (rows.some((r) => r.utr_number === input.utrNumber)) {
          throw new DbAppError(
            "DUPLICATE_UTR",
            409,
            "This Transaction ID / UTR has already been submitted."
          );
        }
        if (
          rows.some(
            (r) =>
              r.screenshot_sha256 === screenshotSha256 && r.status !== "rejected"
          )
        ) {
          throw new DbAppError(
            "DUPLICATE_SCREENSHOT",
            409,
            "This payment screenshot has already been used for another active registration."
          );
        }

        const confirmedSlots = rows
          .filter((r) => r.status === "verified")
          .reduce((sum, r) => sum + Number(r.participants), 0);
        const isEarlyBird = confirmedSlots < PRICING_RULES.earlyBirdLimit;
        const pricingTier: PricingTier = isEarlyBird ? "early_bird" : "regular";
        const lockedUnitPrice = isEarlyBird
          ? PRICING_RULES.earlyBirdPrice
          : PRICING_RULES.regularOfferPrice;

        const metaRow: StoredMetaRow = {
          id,
          registration_code: registrationCode,
          full_name: input.fullName,
          email: input.email,
          phone: input.phone,
          student_reg_no: input.studentRegNo,
          participants: input.participants,
          pricing_tier: pricingTier,
          locked_unit_price: lockedUnitPrice,
          total_amount: input.participants * lockedUnitPrice,
          utr_number: input.utrNumber,
          referral_source: input.referralSource,
          screenshot_sha256: screenshotSha256,
          drive_file_url: null,
          sheet_row_synced: false,
          status: "pending",
          rejection_reason: null,
          ticket_code: null,
          verified_by: null,
          verified_at: null,
          created_at: createdAt,
        };

        return {
          nextRows: [metaRow, ...rows],
          result: mapRow(metaRow),
        };
      });
    } catch (err) {
      await blobStore.delete(`screenshots/${id}`).catch(() => undefined);
      throw err;
    }
  }

  const db = getSqliteDb();
  if (db) {
    db.exec("BEGIN IMMEDIATE");
    try {
      const dupUtr = db
        .prepare("SELECT id FROM registrations WHERE utr_number = ? LIMIT 1")
        .get(input.utrNumber);
      if (dupUtr) {
        throw new DbAppError(
          "DUPLICATE_UTR",
          409,
          "This Transaction ID / UTR has already been submitted."
        );
      }

      const dupImg = db
        .prepare(
          "SELECT id FROM registrations WHERE screenshot_sha256 = ? AND status != 'rejected' LIMIT 1"
        )
        .get(screenshotSha256);
      if (dupImg) {
        throw new DbAppError(
          "DUPLICATE_SCREENSHOT",
          409,
          "This payment screenshot has already been used for another active registration."
        );
      }

      const slotRow = db
        .prepare(
          "SELECT COALESCE(SUM(participants), 0) AS confirmed_slots FROM registrations WHERE status = 'verified'"
        )
        .get();
      const confirmedSlots = Number(slotRow?.confirmed_slots ?? 0);
      const isEarlyBird = confirmedSlots < PRICING_RULES.earlyBirdLimit;
      const pricingTier: PricingTier = isEarlyBird ? "early_bird" : "regular";
      const lockedUnitPrice = isEarlyBird
        ? PRICING_RULES.earlyBirdPrice
        : PRICING_RULES.regularOfferPrice;
      const totalAmount = input.participants * lockedUnitPrice;

      db.prepare(
        `INSERT INTO registrations (
          id, registration_code, full_name, email, phone, student_reg_no,
          participants, pricing_tier, locked_unit_price, total_amount,
          utr_number, referral_source, screenshot_mime, screenshot_base64, screenshot_sha256,
          status, created_at
        ) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,'pending',?)`
      ).run(
        id,
        registrationCode,
        input.fullName,
        input.email,
        input.phone,
        input.studentRegNo,
        input.participants,
        pricingTier,
        lockedUnitPrice,
        totalAmount,
        input.utrNumber,
        input.referralSource,
        input.screenshotMime,
        screenshotBase64,
        screenshotSha256,
        createdAt
      );

      const row = db
        .prepare(
          `SELECT id, registration_code, full_name, email, phone, student_reg_no,
            participants, pricing_tier, locked_unit_price, total_amount,
            utr_number, referral_source, drive_file_url, sheet_row_synced, status,
            rejection_reason, ticket_code, verified_by, verified_at, created_at
           FROM registrations WHERE id = ?`
        )
        .get(id);

      db.exec("COMMIT");
      return mapRow(row);
    } catch (err) {
      try {
        db.exec("ROLLBACK");
      } catch {
        // ignore rollback error
      }
      throw err;
    }
  }

  // Ephemeral JSON fallback
  const rows = readJsonRows();
  if (rows.some((r) => r.utr_number === input.utrNumber)) {
    throw new DbAppError(
      "DUPLICATE_UTR",
      409,
      "This Transaction ID / UTR has already been submitted."
    );
  }
  if (
    rows.some(
      (r) => r.screenshot_sha256 === screenshotSha256 && r.status !== "rejected"
    )
  ) {
    throw new DbAppError(
      "DUPLICATE_SCREENSHOT",
      409,
      "This payment screenshot has already been used for another active registration."
    );
  }
  const confirmedSlots = rows
    .filter((r) => r.status === "verified")
    .reduce((sum, r) => sum + Number(r.participants), 0);
  const isEarlyBird = confirmedSlots < PRICING_RULES.earlyBirdLimit;
  const pricingTier: PricingTier = isEarlyBird ? "early_bird" : "regular";
  const lockedUnitPrice = isEarlyBird
    ? PRICING_RULES.earlyBirdPrice
    : PRICING_RULES.regularOfferPrice;
  const newRow: StoredRow = {
    id,
    registration_code: registrationCode,
    full_name: input.fullName,
    email: input.email,
    phone: input.phone,
    student_reg_no: input.studentRegNo,
    participants: input.participants,
    pricing_tier: pricingTier,
    locked_unit_price: lockedUnitPrice,
    total_amount: input.participants * lockedUnitPrice,
    utr_number: input.utrNumber,
    referral_source: input.referralSource,
    screenshot_mime: input.screenshotMime,
    screenshot_base64: screenshotBase64,
    screenshot_sha256: screenshotSha256,
    drive_file_url: null,
    sheet_row_synced: false,
    status: "pending",
    rejection_reason: null,
    ticket_code: null,
    verified_by: null,
    verified_at: null,
    created_at: createdAt,
  };
  writeJsonRows([newRow, ...rows]);
  return mapRow(newRow);
}

export async function updateIntegrationMetadata(
  id: string,
  driveFileUrl: string | null,
  sheetRowSynced: boolean
): Promise<void> {
  if (usePostgres) {
    const pool = await getPgPool();
    await pool.query(
      "UPDATE registrations SET drive_file_url = COALESCE($1, drive_file_url), sheet_row_synced = $2 WHERE id = $3",
      [driveFileUrl, sheetRowSynced, id]
    );
    return;
  }

  const blobStore = tryGetNetlifyStore();
  if (blobStore) {
    await blobsMutateIndex(blobStore, (rows) => {
      const target = rows.find((r) => r.id === id);
      if (target) {
        if (driveFileUrl) target.drive_file_url = driveFileUrl;
        target.sheet_row_synced = sheetRowSynced;
      }
      return { nextRows: rows, result: undefined };
    });
    return;
  }

  const db = getSqliteDb();
  if (db) {
    db.prepare(
      "UPDATE registrations SET drive_file_url = COALESCE(?, drive_file_url), sheet_row_synced = ? WHERE id = ?"
    ).run(driveFileUrl, sheetRowSynced ? 1 : 0, id);
    return;
  }

  const rows = readJsonRows();
  const target = rows.find((r) => r.id === id);
  if (target) {
    if (driveFileUrl) target.drive_file_url = driveFileUrl;
    target.sheet_row_synced = sheetRowSynced;
    writeJsonRows(rows);
  }
}

export async function trackRegistration(
  registrationCode: string,
  credential: string
): Promise<RegistrationPublicRecord | null> {
  const code = registrationCode.trim().toUpperCase();
  const credRaw = credential.trim();
  const credUpper = credRaw.toUpperCase();
  const credPhone = credRaw.replace(/[\s\-+]/g, "").replace(/^91(?=\d{10}$)/, "");

  if (usePostgres) {
    const pool = await getPgPool();
    const res = await pool.query(
      `SELECT id, registration_code, full_name, email, phone, student_reg_no,
        participants, pricing_tier, locked_unit_price, total_amount,
        utr_number, referral_source, drive_file_url, sheet_row_synced, status,
        rejection_reason, ticket_code, verified_by, verified_at, created_at
       FROM registrations
       WHERE registration_code = $1 AND (phone = $2 OR student_reg_no = $3)
       LIMIT 1`,
      [code, credPhone, credUpper]
    );
    return res.rows[0] ? mapRow(res.rows[0]) : null;
  }

  const blobStore = tryGetNetlifyStore();
  if (blobStore) {
    const { rows } = await blobsReadIndex(blobStore);
    const found = rows.find(
      (r) =>
        r.registration_code === code &&
        (r.phone === credPhone || r.student_reg_no === credUpper)
    );
    return found ? mapRow(found) : null;
  }

  const db = getSqliteDb();
  if (db) {
    const row = db
      .prepare(
        `SELECT id, registration_code, full_name, email, phone, student_reg_no,
          participants, pricing_tier, locked_unit_price, total_amount,
          utr_number, referral_source, drive_file_url, sheet_row_synced, status,
          rejection_reason, ticket_code, verified_by, verified_at, created_at
         FROM registrations
         WHERE registration_code = ? AND (phone = ? OR student_reg_no = ?)
         LIMIT 1`
      )
      .get(code, credPhone, credUpper);
    return row ? mapRow(row) : null;
  }

  const rows = readJsonRows();
  const found = rows.find(
    (r) =>
      r.registration_code === code &&
      (r.phone === credPhone || r.student_reg_no === credUpper)
  );
  return found ? mapRow(found) : null;
}

export async function listRegistrations(
  statusFilter?: string,
  search?: string
): Promise<RegistrationPublicRecord[]> {
  const cleanSearch = search?.trim().toLowerCase() || "";
  const hasFilter =
    statusFilter === "pending" ||
    statusFilter === "verified" ||
    statusFilter === "rejected";

  if (usePostgres) {
    const pool = await getPgPool();
    const params: string[] = [];
    const conditions: string[] = [];
    if (hasFilter) {
      params.push(statusFilter!);
      conditions.push(`status = $${params.length}`);
    }
    if (cleanSearch) {
      params.push(`%${cleanSearch}%`);
      const p = `$${params.length}`;
      conditions.push(
        `(LOWER(full_name) LIKE ${p} OR LOWER(registration_code) LIKE ${p} OR LOWER(student_reg_no) LIKE ${p} OR LOWER(utr_number) LIKE ${p} OR phone LIKE ${p})`
      );
    }
    const where = conditions.length ? `WHERE ${conditions.join(" AND ")}` : "";
    const res = await pool.query(
      `SELECT id, registration_code, full_name, email, phone, student_reg_no,
        participants, pricing_tier, locked_unit_price, total_amount,
        utr_number, referral_source, drive_file_url, sheet_row_synced, status,
        rejection_reason, ticket_code, verified_by, verified_at, created_at
       FROM registrations ${where}
       ORDER BY created_at DESC`,
      params
    );
    return res.rows.map(mapRow);
  }

  const blobStore = tryGetNetlifyStore();
  if (blobStore) {
    const { rows } = await blobsReadIndex(blobStore);
    return rows
      .filter((r) => (!hasFilter ? true : r.status === statusFilter))
      .filter((r) =>
        !cleanSearch
          ? true
          : r.full_name.toLowerCase().includes(cleanSearch) ||
            r.registration_code.toLowerCase().includes(cleanSearch) ||
            r.student_reg_no.toLowerCase().includes(cleanSearch) ||
            r.utr_number.toLowerCase().includes(cleanSearch) ||
            r.phone.includes(cleanSearch)
      )
      .sort((a, b) => b.created_at.localeCompare(a.created_at))
      .map(mapRow);
  }

  const db = getSqliteDb();
  if (db) {
    const params: string[] = [];
    const conditions: string[] = [];
    if (hasFilter) {
      params.push(statusFilter!);
      conditions.push("status = ?");
    }
    if (cleanSearch) {
      const like = `%${cleanSearch}%`;
      params.push(like, like, like, like, like);
      conditions.push(
        "(LOWER(full_name) LIKE ? OR LOWER(registration_code) LIKE ? OR LOWER(student_reg_no) LIKE ? OR LOWER(utr_number) LIKE ? OR phone LIKE ?)"
      );
    }
    const where = conditions.length ? `WHERE ${conditions.join(" AND ")}` : "";
    const rows = db
      .prepare(
        `SELECT id, registration_code, full_name, email, phone, student_reg_no,
          participants, pricing_tier, locked_unit_price, total_amount,
          utr_number, referral_source, drive_file_url, sheet_row_synced, status,
          rejection_reason, ticket_code, verified_by, verified_at, created_at
         FROM registrations ${where}
         ORDER BY created_at DESC`
      )
      .all(...params);
    return rows.map(mapRow);
  }

  return readJsonRows()
    .filter((r) => (!hasFilter ? true : r.status === statusFilter))
    .filter((r) =>
      !cleanSearch
        ? true
        : r.full_name.toLowerCase().includes(cleanSearch) ||
          r.registration_code.toLowerCase().includes(cleanSearch) ||
          r.student_reg_no.toLowerCase().includes(cleanSearch) ||
          r.utr_number.toLowerCase().includes(cleanSearch) ||
          r.phone.includes(cleanSearch)
    )
    .sort((a, b) => b.created_at.localeCompare(a.created_at))
    .map(mapRow);
}

export async function getRegistrationScreenshot(
  id: string
): Promise<{ mime: string; buffer: Buffer } | null> {
  if (usePostgres) {
    const pool = await getPgPool();
    const res = await pool.query(
      "SELECT screenshot_mime, screenshot_base64 FROM registrations WHERE id = $1 LIMIT 1",
      [id]
    );
    const row = res.rows[0];
    if (!row) return null;
    return {
      mime: String(row.screenshot_mime),
      buffer: Buffer.from(String(row.screenshot_base64), "base64"),
    };
  }

  const blobStore = tryGetNetlifyStore();
  if (blobStore) {
    let data: { mime?: string; base64?: string } | null = null;
    try {
      data = (await blobStore.get(`screenshots/${id}`, {
        type: "json",
        consistency: "strong",
      })) as { mime?: string; base64?: string } | null;
    } catch (err) {
      if (err instanceof Error && err.name === "BlobsConsistencyError") {
        data = (await blobStore.get(`screenshots/${id}`, {
          type: "json",
          consistency: "eventual",
        })) as { mime?: string; base64?: string } | null;
      } else {
        throw err;
      }
    }
    if (!data?.base64) return null;
    return {
      mime: data.mime || "image/jpeg",
      buffer: Buffer.from(data.base64, "base64"),
    };
  }

  const db = getSqliteDb();
  if (db) {
    const row = db
      .prepare(
        "SELECT screenshot_mime, screenshot_base64 FROM registrations WHERE id = ? LIMIT 1"
      )
      .get(id);
    if (!row) return null;
    return {
      mime: String(row.screenshot_mime),
      buffer: Buffer.from(String(row.screenshot_base64), "base64"),
    };
  }

  const found = readJsonRows().find((r) => r.id === id);
  if (!found) return null;
  return {
    mime: found.screenshot_mime,
    buffer: Buffer.from(found.screenshot_base64, "base64"),
  };
}

export async function verifyRegistration(
  id: string,
  adminUsername: string,
  allowGraceOverride = false
): Promise<RegistrationPublicRecord> {
  const verifiedAt = new Date().toISOString();

  if (usePostgres) {
    const pool = await getPgPool();
    const client = await pool.connect();
    try {
      await client.query("BEGIN");
      await client.query("SELECT pg_advisory_xact_lock(742026)");

      const targetRes = await client.query(
        "SELECT * FROM registrations WHERE id = $1 FOR UPDATE",
        [id]
      );
      const reg = targetRes.rows[0];
      if (!reg) {
        throw new DbAppError("NOT_FOUND", 404, "Registration not found");
      }
      if (reg.status === "verified") {
        await client.query("COMMIT");
        return mapRow(reg);
      }

      const slotRes = await client.query(
        "SELECT COALESCE(SUM(participants), 0) AS confirmed_slots FROM registrations WHERE status = 'verified'"
      );
      const confirmedSlots = Number(slotRes.rows[0]?.confirmed_slots ?? 0);

      if (
        reg.pricing_tier === "early_bird" &&
        confirmedSlots + Number(reg.participants) > PRICING_RULES.earlyBirdLimit &&
        !allowGraceOverride
      ) {
        const remaining = Math.max(0, PRICING_RULES.earlyBirdLimit - confirmedSlots);
        throw new DbAppError(
          "EARLY_BIRD_LIMIT_EXCEEDED",
          409,
          `Early Bird limit (50) reached: only ${remaining} Early Bird slot(s) remain, but this booking has ${reg.participants} participant(s). Reject & collect difference or use Grace Override.`
        );
      }

      const ticketCode = reg.ticket_code || generateCode("TCK-SN");
      const updated = await client.query(
        `UPDATE registrations
         SET status = 'verified', rejection_reason = NULL, ticket_code = $1, verified_by = $2, verified_at = $3
         WHERE id = $4
         RETURNING id, registration_code, full_name, email, phone, student_reg_no,
           participants, pricing_tier, locked_unit_price, total_amount,
           utr_number, referral_source, drive_file_url, sheet_row_synced, status,
           rejection_reason, ticket_code, verified_by, verified_at, created_at`,
        [ticketCode, adminUsername, verifiedAt, id]
      );
      await client.query("COMMIT");
      return mapRow(updated.rows[0]);
    } catch (err) {
      await client.query("ROLLBACK").catch(() => undefined);
      throw err;
    } finally {
      client.release();
    }
  }

  const blobStore = tryGetNetlifyStore();
  if (blobStore) {
    return blobsMutateIndex(blobStore, (rows) => {
      const reg = rows.find((r) => r.id === id);
      if (!reg) {
        throw new DbAppError("NOT_FOUND", 404, "Registration not found");
      }
      if (reg.status === "verified") {
        return { nextRows: rows, result: mapRow(reg) };
      }

      const confirmedSlots = rows
        .filter((r) => r.status === "verified")
        .reduce((sum, r) => sum + Number(r.participants), 0);

      if (
        reg.pricing_tier === "early_bird" &&
        confirmedSlots + Number(reg.participants) > PRICING_RULES.earlyBirdLimit &&
        !allowGraceOverride
      ) {
        const remaining = Math.max(0, PRICING_RULES.earlyBirdLimit - confirmedSlots);
        throw new DbAppError(
          "EARLY_BIRD_LIMIT_EXCEEDED",
          409,
          `Early Bird limit (50) reached: only ${remaining} Early Bird slot(s) remain, but this booking has ${reg.participants} participant(s). Reject & collect difference or use Grace Override.`
        );
      }

      reg.status = "verified";
      reg.rejection_reason = null;
      reg.ticket_code = reg.ticket_code || generateCode("TCK-SN");
      reg.verified_by = adminUsername;
      reg.verified_at = verifiedAt;
      return { nextRows: rows, result: mapRow(reg) };
    });
  }

  const db = getSqliteDb();
  if (db) {
    db.exec("BEGIN IMMEDIATE");
    try {
      const reg = db
        .prepare("SELECT * FROM registrations WHERE id = ? LIMIT 1")
        .get(id);
      if (!reg) {
        throw new DbAppError("NOT_FOUND", 404, "Registration not found");
      }
      if (reg.status === "verified") {
        db.exec("COMMIT");
        return mapRow(reg);
      }

      const slotRow = db
        .prepare(
          "SELECT COALESCE(SUM(participants), 0) AS confirmed_slots FROM registrations WHERE status = 'verified'"
        )
        .get();
      const confirmedSlots = Number(slotRow?.confirmed_slots ?? 0);

      if (
        reg.pricing_tier === "early_bird" &&
        confirmedSlots + Number(reg.participants) > PRICING_RULES.earlyBirdLimit &&
        !allowGraceOverride
      ) {
        const remaining = Math.max(0, PRICING_RULES.earlyBirdLimit - confirmedSlots);
        throw new DbAppError(
          "EARLY_BIRD_LIMIT_EXCEEDED",
          409,
          `Early Bird limit (50) reached: only ${remaining} Early Bird slot(s) remain, but this booking has ${reg.participants} participant(s). Reject & collect difference or use Grace Override.`
        );
      }

      const ticketCode = reg.ticket_code || generateCode("TCK-SN");
      db.prepare(
        `UPDATE registrations
         SET status = 'verified', rejection_reason = NULL, ticket_code = ?, verified_by = ?, verified_at = ?
         WHERE id = ?`
      ).run(ticketCode, adminUsername, verifiedAt, id);

      const updated = db
        .prepare(
          `SELECT id, registration_code, full_name, email, phone, student_reg_no,
            participants, pricing_tier, locked_unit_price, total_amount,
            utr_number, referral_source, drive_file_url, sheet_row_synced, status,
            rejection_reason, ticket_code, verified_by, verified_at, created_at
           FROM registrations WHERE id = ?`
        )
        .get(id);

      db.exec("COMMIT");
      return mapRow(updated);
    } catch (err) {
      try {
        db.exec("ROLLBACK");
      } catch {
        // ignore rollback error
      }
      throw err;
    }
  }

  const rows = readJsonRows();
  const reg = rows.find((r) => r.id === id);
  if (!reg) {
    throw new DbAppError("NOT_FOUND", 404, "Registration not found");
  }
  if (reg.status === "verified") return mapRow(reg);

  const confirmedSlots = rows
    .filter((r) => r.status === "verified")
    .reduce((sum, r) => sum + Number(r.participants), 0);

  if (
    reg.pricing_tier === "early_bird" &&
    confirmedSlots + Number(reg.participants) > PRICING_RULES.earlyBirdLimit &&
    !allowGraceOverride
  ) {
    const remaining = Math.max(0, PRICING_RULES.earlyBirdLimit - confirmedSlots);
    throw new DbAppError(
      "EARLY_BIRD_LIMIT_EXCEEDED",
      409,
      `Early Bird limit (50) reached: only ${remaining} Early Bird slot(s) remain, but this booking has ${reg.participants} participant(s).`
    );
  }

  reg.status = "verified";
  reg.rejection_reason = null;
  reg.ticket_code = reg.ticket_code || generateCode("TCK-SN");
  reg.verified_by = adminUsername;
  reg.verified_at = verifiedAt;
  writeJsonRows(rows);
  return mapRow(reg);
}

export async function rejectRegistration(
  id: string,
  adminUsername: string,
  reason: string
): Promise<RegistrationPublicRecord> {
  const cleanReason = reason.trim() || "Payment screenshot or UTR could not be verified";
  const verifiedAt = new Date().toISOString();

  if (usePostgres) {
    const pool = await getPgPool();
    const res = await pool.query(
      `UPDATE registrations
       SET status = 'rejected', rejection_reason = $1, ticket_code = NULL, verified_by = $2, verified_at = $3
       WHERE id = $4
       RETURNING id, registration_code, full_name, email, phone, student_reg_no,
         participants, pricing_tier, locked_unit_price, total_amount,
         utr_number, referral_source, drive_file_url, sheet_row_synced, status,
         rejection_reason, ticket_code, verified_by, verified_at, created_at`,
      [cleanReason, adminUsername, verifiedAt, id]
    );
    if (!res.rows[0]) {
      throw new DbAppError("NOT_FOUND", 404, "Registration not found");
    }
    return mapRow(res.rows[0]);
  }

  const blobStore = tryGetNetlifyStore();
  if (blobStore) {
    return blobsMutateIndex(blobStore, (rows) => {
      const reg = rows.find((r) => r.id === id);
      if (!reg) {
        throw new DbAppError("NOT_FOUND", 404, "Registration not found");
      }
      reg.status = "rejected";
      reg.rejection_reason = cleanReason;
      reg.ticket_code = null;
      reg.verified_by = adminUsername;
      reg.verified_at = verifiedAt;
      return { nextRows: rows, result: mapRow(reg) };
    });
  }

  const db = getSqliteDb();
  if (db) {
    const existing = db.prepare("SELECT id FROM registrations WHERE id = ?").get(id);
    if (!existing) {
      throw new DbAppError("NOT_FOUND", 404, "Registration not found");
    }
    db.prepare(
      `UPDATE registrations
       SET status = 'rejected', rejection_reason = ?, ticket_code = NULL, verified_by = ?, verified_at = ?
       WHERE id = ?`
    ).run(cleanReason, adminUsername, verifiedAt, id);

    const updated = db
      .prepare(
        `SELECT id, registration_code, full_name, email, phone, student_reg_no,
          participants, pricing_tier, locked_unit_price, total_amount,
          utr_number, referral_source, drive_file_url, sheet_row_synced, status,
          rejection_reason, ticket_code, verified_by, verified_at, created_at
         FROM registrations WHERE id = ?`
      )
      .get(id);

    return mapRow(updated);
  }

  const rows = readJsonRows();
  const reg = rows.find((r) => r.id === id);
  if (!reg) {
    throw new DbAppError("NOT_FOUND", 404, "Registration not found");
  }
  reg.status = "rejected";
  reg.rejection_reason = cleanReason;
  reg.ticket_code = null;
  reg.verified_by = adminUsername;
  reg.verified_at = verifiedAt;
  writeJsonRows(rows);
  return mapRow(reg);
}
