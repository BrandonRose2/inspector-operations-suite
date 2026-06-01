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
  getEmployeeById,
  getRecordsByEmployee,
  createRecord,
  updateRecord,
  deleteRecord as deleteRecordDb,
  getAllRecordsForAdmin,
} from "../employeeDb";

const EMPLOYEE_COOKIE = "emp_session";
const ADMIN_PIN = "3698";
const EIGHT_HOURS_MS = 1000 * 60 * 60 * 8;

// ── JWT helpers for employee sessions ──
function getSecret() {
  return new TextEncoder().encode(ENV.cookieSecret + "_emp");
}

async function signEmployeeToken(employeeId: number, employeeName: string): Promise<string> {
  return new SignJWT({ employeeId, employeeName })
    .setProtectedHeader({ alg: "HS256" })
    .setExpirationTime(Math.floor((Date.now() + EIGHT_HOURS_MS) / 1000))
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
export async function getEmployeeFromReq(req: any): Promise<{ employeeId: number; employeeName: string } | null> {
  const raw = req.headers.cookie ?? "";
  const match = raw.match(new RegExp(`(?:^|;\\s*)${EMPLOYEE_COOKIE}=([^;]+)`));
  if (!match) return null;
  return verifyEmployeeToken(decodeURIComponent(match[1]));
}

// ── Employee list (the company roster) ──
export const EMPLOYEE_LIST = [
  "Amunique Cannon",
  "Arlene Lantigua",
  "Arlene Vinson",
  "Ashley Clay",
  "Asjia Carter",
  "Betty Arciba",
  "Blake Weddington",
  "Brandy Amador",
  "Cherelle Desmore",
  "Cierra Pritchett",
  "Crystal Harmon",
  "Deon Tolliver",
  "Dequanta Sutherland",
  "Deysi Avila",
  "Dorothy Davis",
  "Erica Finch",
  "Erica Kennedy",
  "Ethan Cowles",
  "Erika Scales",
  "Gennady Prilutsky",
  "Ginger Positerry",
  "Hailey Huber",
  "Heather Hein",
  "Heather Maya",
  "Heather Snyder",
  "James Abeyta",
  "Johann Armstead",
  "Jr. Rolon",
  "Kathleen Aurand",
  "Katrina Weekly",
  "Ketorah Parks",
  "Kiara Brown",
  "Kimberly Powell",
  "Kristina Marshall",
  "Leslie Rolon",
  "Lyndon Jernigan",
  "Marc Menowitz",
  "Nicole Chriqui",
  "Nikki Moreno",
  "Priscilla Walters",
  "Robert Sagarang",
  "Rosa Villarroel",
  "Sandra Crump",
  "Shraga Kurs",
  "Stephanie Delong",
  "Steve Rand",
  "Susan Lopez",
  "Susana Padilla",
  "Susie Rogers",
  "Tammie Gray",
  "Tammy Davis",
  "Tarshia Pierce",
  "Toni McCullough",
  "Valencia Patterson",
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

  // Passwordless login: find or create employee account by name, set session
  login: publicProcedure
    .input(z.object({ name: z.string().min(1) }))
    .mutation(async ({ input, ctx }) => {
      if (!EMPLOYEE_LIST.includes(input.name)) {
        throw new TRPCError({ code: "BAD_REQUEST", message: "Employee name not found in company roster." });
      }
      // Find existing account or create one automatically
      let emp = await getEmployeeByName(input.name);
      if (!emp) {
        emp = await createEmployee(input.name);
        if (!emp) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Failed to create account." });
      } else {
        await updateEmployeeLastLogin(emp.id);
      }
      const token = await signEmployeeToken(emp.id, emp.employeeName);
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.cookie(EMPLOYEE_COOKIE, token, {
        ...cookieOptions,
        maxAge: EIGHT_HOURS_MS,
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
