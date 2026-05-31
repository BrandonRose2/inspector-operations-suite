import { TRPCError } from "@trpc/server";
import { z } from "zod";
import { publicProcedure, router } from "../_core/trpc";
import { getSessionCookieOptions } from "../_core/cookies";
import { COOKIE_NAME, ONE_YEAR_MS } from "@shared/const";
import { SignJWT, jwtVerify } from "jose";
import { ENV } from "../_core/env";
import {
  getEmployeeByName,
  createEmployee,
  updateEmployeeLastLogin,
  getAllEmployees,
  hashPassword,
  getEmployeeById,
  getRecordsByEmployee,
  createRecord,
  updateRecord,
  deleteRecord as deleteRecordDb,
  getAllRecordsForAdmin,
} from "../employeeDb";

const EMPLOYEE_COOKIE = "emp_session";
const ADMIN_PIN = "3698";

// ── JWT helpers for employee sessions ──
function getSecret() {
  return new TextEncoder().encode(ENV.cookieSecret + "_emp");
}

async function signEmployeeToken(employeeId: number, employeeName: string): Promise<string> {
  return new SignJWT({ employeeId, employeeName })
    .setProtectedHeader({ alg: "HS256" })
    .setExpirationTime(Math.floor((Date.now() + ONE_YEAR_MS) / 1000))
    .sign(getSecret());
}

async function verifyEmployeeToken(token: string): Promise<{ employeeId: number; employeeName: string } | null> {
  try {
    const { payload } = await jwtVerify(token, getSecret(), { algorithms: ["HS256"] });
    const { employeeId, employeeName } = payload as Record<string, unknown>;
    if (typeof employeeId !== "number" || typeof employeeName !== "string") return null;
    return { employeeId, employeeName };
  } catch {
    return null;
  }
}

// ── Middleware: require employee session ──
async function getEmployeeFromReq(req: any): Promise<{ employeeId: number; employeeName: string } | null> {
  const raw = req.headers.cookie ?? "";
  const match = raw.match(new RegExp(`(?:^|;\\s*)${EMPLOYEE_COOKIE}=([^;]+)`));
  if (!match) return null;
  return verifyEmployeeToken(decodeURIComponent(match[1]));
}

// ── Employee list (the company roster) ──
export const EMPLOYEE_LIST = [
  "Leslie",
  "Brandon",
  "Chris",
  "Bob",
  "Alicia",
  "Marcus",
  "Tanya",
  "Darnell",
  "Keisha",
  "Raymond",
  "Monique",
  "Terrence",
  "Latoya",
  "Derrick",
  "Shanice",
  "Andre",
  "Brittany",
  "Jamal",
  "Renee",
  "Calvin",
];

export const employeeRouter = router({
  // Get the full employee roster for the login dropdown
  getEmployeeList: publicProcedure.query(() => EMPLOYEE_LIST),

  // Check current employee session
  me: publicProcedure.query(async ({ ctx }) => {
    const session = await getEmployeeFromReq(ctx.req);
    if (!session) return null;
    const emp = await getEmployeeById(session.employeeId);
    if (!emp) return null;
    return { id: emp.id, name: emp.employeeName };
  }),

  // Check if an employee has already registered (has a password set)
  checkRegistered: publicProcedure
    .input(z.object({ name: z.string().min(1) }))
    .query(async ({ input }) => {
      const emp = await getEmployeeByName(input.name);
      return { registered: !!emp };
    }),

  // Register: first-time password setup
  register: publicProcedure
    .input(z.object({
      name: z.string().min(1),
      password: z.string().min(6, "Password must be at least 6 characters"),
    }))
    .mutation(async ({ input, ctx }) => {
      const existing = await getEmployeeByName(input.name);
      if (existing) {
        throw new TRPCError({ code: "CONFLICT", message: "This employee already has a password set. Please log in instead." });
      }
      if (!EMPLOYEE_LIST.includes(input.name)) {
        throw new TRPCError({ code: "BAD_REQUEST", message: "Employee name not found in company roster." });
      }
      const emp = await createEmployee(input.name, input.password);
      if (!emp) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Failed to create account." });

      const token = await signEmployeeToken(emp.id, emp.employeeName);
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.cookie(EMPLOYEE_COOKIE, token, {
        ...cookieOptions,
        maxAge: ONE_YEAR_MS,
      });
      return { success: true, name: emp.employeeName };
    }),

  // Login: verify password and set session
  login: publicProcedure
    .input(z.object({
      name: z.string().min(1),
      password: z.string().min(1),
    }))
    .mutation(async ({ input, ctx }) => {
      const emp = await getEmployeeByName(input.name);
      if (!emp) {
        throw new TRPCError({ code: "NOT_FOUND", message: "No account found. Please register first." });
      }
      const hash = hashPassword(input.password);
      if (hash !== emp.passwordHash) {
        throw new TRPCError({ code: "UNAUTHORIZED", message: "Incorrect password." });
      }
      await updateEmployeeLastLogin(emp.id);
      const token = await signEmployeeToken(emp.id, emp.employeeName);
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.cookie(EMPLOYEE_COOKIE, token, {
        ...cookieOptions,
        maxAge: ONE_YEAR_MS,
      });
      return { success: true, name: emp.employeeName };
    }),

  // Logout: clear employee session cookie
  logout: publicProcedure.mutation(({ ctx }) => {
    const cookieOptions = getSessionCookieOptions(ctx.req);
    ctx.res.clearCookie(EMPLOYEE_COOKIE, { ...cookieOptions, maxAge: -1 });
    return { success: true };
  }),

  // ── Inspection Records (scoped to logged-in employee) ──
  records: router({
    list: publicProcedure.query(async ({ ctx }) => {
      const session = await getEmployeeFromReq(ctx.req);
      if (!session) throw new TRPCError({ code: "UNAUTHORIZED", message: "Not logged in." });
      return getRecordsByEmployee(session.employeeId);
    }),

    create: publicProcedure
      .input(z.object({ recordName: z.string().min(1), data: z.string() }))
      .mutation(async ({ input, ctx }) => {
        const session = await getEmployeeFromReq(ctx.req);
        if (!session) throw new TRPCError({ code: "UNAUTHORIZED", message: "Not logged in." });
        return createRecord(session.employeeId, input.recordName, input.data);
      }),

    update: publicProcedure
      .input(z.object({ id: z.number(), recordName: z.string().min(1), data: z.string() }))
      .mutation(async ({ input, ctx }) => {
        const session = await getEmployeeFromReq(ctx.req);
        if (!session) throw new TRPCError({ code: "UNAUTHORIZED", message: "Not logged in." });
        await updateRecord(input.id, session.employeeId, input.recordName, input.data);
        return { success: true };
      }),

    delete: publicProcedure
      .input(z.object({ id: z.number() }))
      .mutation(async ({ input, ctx }) => {
        const session = await getEmployeeFromReq(ctx.req);
        if (!session) throw new TRPCError({ code: "UNAUTHORIZED", message: "Not logged in." });
        await deleteRecordDb(input.id, session.employeeId);
        return { success: true };
      }),
  }),

  // ── Admin procedures ──
  admin: router({
    verify: publicProcedure
      .input(z.object({ pin: z.string() }))
      .mutation(({ input }) => {
        if (input.pin !== ADMIN_PIN) {
          throw new TRPCError({ code: "UNAUTHORIZED", message: "Incorrect PIN." });
        }
        return { success: true };
      }),

    getEmployees: publicProcedure
      .input(z.object({ pin: z.string() }))
      .query(async ({ input }) => {
        if (input.pin !== ADMIN_PIN) throw new TRPCError({ code: "UNAUTHORIZED", message: "Incorrect PIN." });
        return getAllEmployees();
      }),

    getAllRecords: publicProcedure
      .input(z.object({ pin: z.string() }))
      .query(async ({ input }) => {
        if (input.pin !== ADMIN_PIN) throw new TRPCError({ code: "UNAUTHORIZED", message: "Incorrect PIN." });
        return getAllRecordsForAdmin();
      }),
  }),
});
