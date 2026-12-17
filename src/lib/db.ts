import { createHash, randomBytes } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { Pool, type PoolClient } from "pg";
import { PRICING_RULES } from "./trip-data";

export type RegistrationStatus = "pending" | "verified" | "rejected";
export type PricingTier = "early_bird" | "regular";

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
  status: RegistrationStatus;
  rejectionReason: string | null;
  ticketCode: string | null;
  driveFileUrl: string | null;
  sheetRowSynced: boolean;
  verifiedBy: string | null;
  verifiedAt: string | null;
  createdAt: string;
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
// Driver Detection: PostgreSQL (if DATABASE_URL is set) vs Built-in SQLite
// ---------------------------------------------------------------------------
const usePostgres = Boolean(process.env.DATABASE_URL?.trim());

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type SqliteDb = any;

declare global {
  // eslint-disable-next-line no-var
  var __safarnamaSqlite: SqliteDb | undefined;
  // eslint-disable-next-line no-var
  var __safarnamaPgPool: Pool | undefined;
  // eslint-disable-next-line no-var
  var __safarnamaPgReady: Promise<void> | undefined;
}

function getSqliteDb(): SqliteDb {
  if (!globalThis.__safarnamaSqlite) {
    const dataDir = path.join(process.cwd(), "data");
    fs.mkdirSync(dataDir, { recursive: true });
    const dbPath = path.join(dataDir, "safarnama.db");

    // Node 24 built-in SQLite loaded via getBuiltinModule so Next bundler ignores node:sqlite
    const proc = process as unknown as {
      getBuiltinModule?: (name: string) => { DatabaseSync: new (p: string) => SqliteDb };
    };
    const sqliteMod = proc.getBuiltinModule
      ? proc.getBuiltinModule("node:sqlite")
      : // eslint-disable-next-line no-eval
        eval("require")("node:sqlite");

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

    globalThis.__safarnamaSqlite = db;
  }
  return globalThis.__safarnamaSqlite;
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
    const confirmedSlots = Number(res.rows[0]?.confirmed_slots ?? 0);
    const pendingCount = Number(res.rows[0]?.pending_count ?? 0);
    return computePricingFromSlots(confirmedSlots, pendingCount);
  }

  const db = getSqliteDb();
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

export interface CreateRegistrationInput {
  fullName: string;
  email: string;
  phone: string;
  studentRegNo: string;
  participants: number;
  utrNumber: string;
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
          utr_number, screenshot_mime, screenshot_base64, screenshot_sha256,
          status, created_at
        ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,'pending',$15)
        RETURNING id, registration_code, full_name, email, phone, student_reg_no,
          participants, pricing_tier, locked_unit_price, total_amount,
          utr_number, drive_file_url, sheet_row_synced, status,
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

  // SQLite ACID transaction
  const db = getSqliteDb();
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
        utr_number, screenshot_mime, screenshot_base64, screenshot_sha256,
        status, created_at
      ) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,'pending',?)`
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
      input.screenshotMime,
      screenshotBase64,
      screenshotSha256,
      createdAt
    );

    const row = db
      .prepare(
        `SELECT id, registration_code, full_name, email, phone, student_reg_no,
          participants, pricing_tier, locked_unit_price, total_amount,
          utr_number, drive_file_url, sheet_row_synced, status,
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
  const db = getSqliteDb();
  db.prepare(
    "UPDATE registrations SET drive_file_url = COALESCE(?, drive_file_url), sheet_row_synced = ? WHERE id = ?"
  ).run(driveFileUrl, sheetRowSynced ? 1 : 0, id);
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
        utr_number, drive_file_url, sheet_row_synced, status,
        rejection_reason, ticket_code, verified_by, verified_at, created_at
       FROM registrations
       WHERE registration_code = $1 AND (phone = $2 OR student_reg_no = $3)
       LIMIT 1`,
      [code, credPhone, credUpper]
    );
    return res.rows[0] ? mapRow(res.rows[0]) : null;
  }

  const db = getSqliteDb();
  const row = db
    .prepare(
      `SELECT id, registration_code, full_name, email, phone, student_reg_no,
        participants, pricing_tier, locked_unit_price, total_amount,
        utr_number, drive_file_url, sheet_row_synced, status,
        rejection_reason, ticket_code, verified_by, verified_at, created_at
       FROM registrations
       WHERE registration_code = ? AND (phone = ? OR student_reg_no = ?)
       LIMIT 1`
    )
    .get(code, credPhone, credUpper);

  return row ? mapRow(row) : null;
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
        utr_number, drive_file_url, sheet_row_synced, status,
        rejection_reason, ticket_code, verified_by, verified_at, created_at
       FROM registrations ${where}
       ORDER BY created_at DESC`,
      params
    );
    return res.rows.map(mapRow);
  }

  const db = getSqliteDb();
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
        utr_number, drive_file_url, sheet_row_synced, status,
        rejection_reason, ticket_code, verified_by, verified_at, created_at
       FROM registrations ${where}
       ORDER BY created_at DESC`
    )
    .all(...params);

  return rows.map(mapRow);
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

  const db = getSqliteDb();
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
           utr_number, drive_file_url, sheet_row_synced, status,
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

  const db = getSqliteDb();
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
          utr_number, drive_file_url, sheet_row_synced, status,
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

export async function rejectRegistration(
  id: string,
  adminUsername: string,
  reason: string
): Promise<RegistrationPublicRecord> {
  const cleanReason = reason.trim() || "Payment details could not be verified";
  const verifiedAt = new Date().toISOString();

  if (usePostgres) {
    const pool = await getPgPool();
    const res = await pool.query(
      `UPDATE registrations
       SET status = 'rejected', rejection_reason = $1, ticket_code = NULL, verified_by = $2, verified_at = $3
       WHERE id = $4
       RETURNING id, registration_code, full_name, email, phone, student_reg_no,
         participants, pricing_tier, locked_unit_price, total_amount,
         utr_number, drive_file_url, sheet_row_synced, status,
         rejection_reason, ticket_code, verified_by, verified_at, created_at`,
      [cleanReason, adminUsername, verifiedAt, id]
    );
    if (!res.rows[0]) {
      throw new DbAppError("NOT_FOUND", 404, "Registration not found");
    }
    return mapRow(res.rows[0]);
  }

  const db = getSqliteDb();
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
        utr_number, drive_file_url, sheet_row_synced, status,
        rejection_reason, ticket_code, verified_by, verified_at, created_at
       FROM registrations WHERE id = ?`
    )
    .get(id);

  return mapRow(updated);
}
