import { eq, desc, and } from "drizzle-orm";
import { createHash } from "crypto";
import { drizzle } from "drizzle-orm/mysql2";
import { employeeAccounts, inspectionRecords } from "../drizzle/schema";

let _db: ReturnType<typeof drizzle> | null = null;

export async function getDb() {
  if (!_db && process.env.DATABASE_URL) {
    try {
      _db = drizzle(process.env.DATABASE_URL);
    } catch (error) {
      console.warn("[EmployeeDB] Failed to connect:", error);
      _db = null;
    }
  }
  return _db;
}

// Simple SHA-256 hash — no bcrypt dep needed, good enough for internal tool
export function hashPassword(password: string): string {
  return createHash("sha256").update(password + "hqs_salt_2024").digest("hex");
}

// ── Employee Account Helpers ──

export async function getEmployeeByName(name: string) {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db.select().from(employeeAccounts).where(eq(employeeAccounts.employeeName, name)).limit(1);
  return result[0] ?? undefined;
}

export async function getEmployeeById(id: number) {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db.select().from(employeeAccounts).where(eq(employeeAccounts.id, id)).limit(1);
  return result[0] ?? undefined;
}

export async function createEmployee(name: string, password: string) {
  const db = await getDb();
  if (!db) throw new Error("Database unavailable");
  const passwordHash = hashPassword(password);
  await db.insert(employeeAccounts).values({ employeeName: name, passwordHash });
  return getEmployeeByName(name);
}

export async function updateEmployeeLastLogin(id: number) {
  const db = await getDb();
  if (!db) return;
  await db.update(employeeAccounts).set({ lastLoginAt: new Date() }).where(eq(employeeAccounts.id, id));
}

export async function getAllEmployees() {
  const db = await getDb();
  if (!db) return [];
  return db.select({
    id: employeeAccounts.id,
    employeeName: employeeAccounts.employeeName,
    createdAt: employeeAccounts.createdAt,
    lastLoginAt: employeeAccounts.lastLoginAt,
  }).from(employeeAccounts).orderBy(employeeAccounts.employeeName);
}

// ── Inspection Record Helpers ──

export async function getRecordsByEmployee(employeeId: number) {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(inspectionRecords)
    .where(eq(inspectionRecords.employeeId, employeeId))
    .orderBy(desc(inspectionRecords.updatedAt));
}

export async function createRecord(employeeId: number, recordName: string, data: string) {
  const db = await getDb();
  if (!db) throw new Error("Database unavailable");
  await db.insert(inspectionRecords).values({ employeeId, recordName, data });
  const results = await db.select().from(inspectionRecords)
    .where(eq(inspectionRecords.employeeId, employeeId))
    .orderBy(desc(inspectionRecords.createdAt)).limit(1);
  return results[0];
}

export async function updateRecord(id: number, employeeId: number, recordName: string, data: string) {
  const db = await getDb();
  if (!db) throw new Error("Database unavailable");
  await db.update(inspectionRecords)
    .set({ recordName, data, updatedAt: new Date() })
    .where(and(eq(inspectionRecords.id, id), eq(inspectionRecords.employeeId, employeeId)));
}

export async function deleteRecord(id: number, employeeId: number) {
  const db = await getDb();
  if (!db) throw new Error("Database unavailable");
  await db.delete(inspectionRecords).where(and(eq(inspectionRecords.id, id), eq(inspectionRecords.employeeId, employeeId)));
}

export async function getAllRecordsForAdmin() {
  const db = await getDb();
  if (!db) return [];
  return db.select({
    id: inspectionRecords.id,
    employeeId: inspectionRecords.employeeId,
    employeeName: employeeAccounts.employeeName,
    recordName: inspectionRecords.recordName,
    createdAt: inspectionRecords.createdAt,
    updatedAt: inspectionRecords.updatedAt,
  }).from(inspectionRecords)
    .leftJoin(employeeAccounts, eq(inspectionRecords.employeeId, employeeAccounts.id))
    .orderBy(desc(inspectionRecords.updatedAt));
}
