import { useState } from "react";
import { useLocation } from "wouter";
import { trpc } from "@/lib/trpc";
import { Building2, Lock, Users, FileText, ArrowLeft, ChevronDown, ChevronRight, Clock, CheckCircle2, AlertCircle } from "lucide-react";

export default function AdminPortal() {
  const [, setLocation] = useLocation();
  const [pin, setPin] = useState("");
  const [enteredPin, setEnteredPin] = useState("");
  const [pinError, setPinError] = useState("");
  const [activeTab, setActiveTab] = useState<"employees" | "records">("employees");
  const [expandedEmployee, setExpandedEmployee] = useState<number | null>(null);

  const verifyMutation = trpc.employee.admin.verify.useMutation({
    onSuccess: () => setEnteredPin(pin),
    onError: (e) => setPinError(e.message),
  });

  const { data: employees = [], isLoading: empLoading } = trpc.employee.admin.getEmployees.useQuery(
    { pin: enteredPin },
    { enabled: !!enteredPin }
  );

  const { data: allRecords = [], isLoading: recLoading } = trpc.employee.admin.getAllRecords.useQuery(
    { pin: enteredPin },
    { enabled: !!enteredPin }
  );

  const handlePinSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setPinError("");
    verifyMutation.mutate({ pin });
  };

  const formatDate = (d: Date | string | null | undefined) => {
    if (!d) return "—";
    return new Date(d).toLocaleString();
  };

  const getRecordsForEmployee = (employeeId: number) =>
    allRecords.filter(r => r.employeeId === employeeId);

  // ── PIN Gate ──
  if (!enteredPin) {
    return (
      <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center p-4">
        <div className="mb-8 text-center">
          <div className="flex items-center justify-center gap-2 mb-3">
            <Building2 className="h-8 w-8 text-amber-400" />
            <span className="text-2xl font-bold text-white tracking-wide">Admin Portal</span>
          </div>
          <p className="text-xs text-slate-400">ApartmentCorp Inspector Operations Suite</p>
        </div>

        <div className="w-full max-w-sm bg-slate-900 border border-white/10 rounded-2xl shadow-2xl p-7">
          <div className="flex items-center gap-2 mb-1">
            <Lock className="h-4 w-4 text-amber-400" />
            <h2 className="text-base font-bold text-white">Enter Admin PIN</h2>
          </div>
          <p className="text-xs text-slate-400 mb-5">This area is restricted to administrators only.</p>

          <form onSubmit={handlePinSubmit} className="space-y-4">
            <input
              type="password"
              value={pin}
              onChange={(e) => { setPin(e.target.value); setPinError(""); }}
              placeholder="Enter PIN"
              maxLength={8}
              className="w-full px-4 py-2.5 bg-slate-800 border border-white/10 rounded-lg text-sm text-white placeholder-slate-500 focus:outline-none focus:border-amber-400/60 transition-all text-center tracking-[0.3em] text-lg font-mono"
              autoFocus
            />
            {pinError && (
              <div className="flex items-center gap-2 text-xs text-red-400 bg-red-500/10 border border-red-500/20 rounded-lg px-3 py-2">
                <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                {pinError}
              </div>
            )}
            <button
              type="submit"
              disabled={!pin || verifyMutation.isPending}
              className="w-full py-2.5 bg-amber-600 hover:bg-amber-500 disabled:opacity-50 disabled:cursor-not-allowed text-white text-sm font-semibold rounded-lg transition-all active:scale-[0.98]"
            >
              {verifyMutation.isPending ? "Verifying…" : "Access Admin Portal"}
            </button>
          </form>
        </div>

        <button
          onClick={() => setLocation("/")}
          className="mt-6 flex items-center gap-1.5 text-xs text-slate-500 hover:text-slate-300 transition-colors"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to App
        </button>
      </div>
    );
  }

  // ── Admin Dashboard ──
  const registeredCount = employees.length;
  const totalInspections = allRecords.length;

  return (
    <div className="min-h-screen bg-slate-950 text-white">
      {/* Header */}
      <div className="border-b border-white/8 bg-slate-900/80 backdrop-blur-sm sticky top-0 z-10">
        <div className="max-w-5xl mx-auto px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Building2 className="h-5 w-5 text-amber-400" />
            <div>
              <h1 className="text-sm font-bold text-white">Admin Portal</h1>
              <p className="text-[10px] text-slate-400">ApartmentCorp Inspector Operations Suite</p>
            </div>
          </div>
          <button
            onClick={() => setLocation("/")}
            className="flex items-center gap-1.5 text-xs text-slate-400 hover:text-white transition-colors"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to App
          </button>
        </div>
      </div>

      <div className="max-w-5xl mx-auto px-4 py-6">
        {/* Stats row */}
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 mb-6">
          <div className="bg-slate-900 border border-white/8 rounded-xl p-4">
            <div className="text-[10px] font-bold uppercase tracking-wider text-blue-300/70 mb-1">Registered Employees</div>
            <div className="text-2xl font-bold text-white">{registeredCount}</div>
            <div className="text-[10px] text-slate-500 mt-0.5">of 20 on roster</div>
          </div>
          <div className="bg-slate-900 border border-white/8 rounded-xl p-4">
            <div className="text-[10px] font-bold uppercase tracking-wider text-blue-300/70 mb-1">Total Inspections</div>
            <div className="text-2xl font-bold text-white">{totalInspections}</div>
            <div className="text-[10px] text-slate-500 mt-0.5">across all employees</div>
          </div>
          <div className="bg-slate-900 border border-white/8 rounded-xl p-4 col-span-2 sm:col-span-1">
            <div className="text-[10px] font-bold uppercase tracking-wider text-blue-300/70 mb-1">Unregistered</div>
            <div className="text-2xl font-bold text-amber-400">{20 - registeredCount}</div>
            <div className="text-[10px] text-slate-500 mt-0.5">employees without accounts</div>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex gap-1 mb-4 bg-slate-900 border border-white/8 rounded-xl p-1 w-fit">
          <button
            onClick={() => setActiveTab("employees")}
            className={`flex items-center gap-1.5 px-4 py-1.5 rounded-lg text-xs font-semibold transition-all ${
              activeTab === "employees"
                ? "bg-blue-600 text-white"
                : "text-slate-400 hover:text-white"
            }`}
          >
            <Users className="h-3.5 w-3.5" />
            Employees
          </button>
          <button
            onClick={() => setActiveTab("records")}
            className={`flex items-center gap-1.5 px-4 py-1.5 rounded-lg text-xs font-semibold transition-all ${
              activeTab === "records"
                ? "bg-blue-600 text-white"
                : "text-slate-400 hover:text-white"
            }`}
          >
            <FileText className="h-3.5 w-3.5" />
            All Records
          </button>
        </div>

        {/* Employees Tab */}
        {activeTab === "employees" && (
          <div className="space-y-2">
            {empLoading ? (
              <div className="text-center py-8 text-slate-500 text-sm">Loading…</div>
            ) : employees.length === 0 ? (
              <div className="text-center py-8 text-slate-500 text-sm">No employees have registered yet.</div>
            ) : (
              employees.map((emp) => {
                const empRecords = getRecordsForEmployee(emp.id);
                const isExpanded = expandedEmployee === emp.id;
                return (
                  <div key={emp.id} className="bg-slate-900 border border-white/8 rounded-xl overflow-hidden">
                    <button
                      onClick={() => setExpandedEmployee(isExpanded ? null : emp.id)}
                      className="w-full flex items-center justify-between px-4 py-3 hover:bg-white/3 transition-colors"
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-blue-600/20 border border-blue-400/30 flex items-center justify-center text-xs font-bold text-blue-300">
                          {emp.employeeName.charAt(0)}
                        </div>
                        <div className="text-left">
                          <div className="text-sm font-semibold text-white">{emp.employeeName}</div>
                          <div className="text-[10px] text-slate-500 flex items-center gap-1.5 mt-0.5">
                            <CheckCircle2 className="h-3 w-3 text-green-400" />
                            Registered {formatDate(emp.createdAt)}
                          </div>
                          <div className="text-[10px] flex items-center gap-1.5 mt-0.5">
                            <Clock className="h-3 w-3 text-amber-400" />
                            <span className={emp.lastLoginAt ? "text-amber-300" : "text-slate-600"}>
                              {emp.lastLoginAt ? `Last login: ${formatDate(emp.lastLoginAt)}` : "Never logged in"}
                            </span>
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-3">
                        <div className="text-right">
                          <div className="text-xs font-semibold text-white">{empRecords.length} inspection{empRecords.length !== 1 ? "s" : ""}</div>
                        </div>
                        {isExpanded ? <ChevronDown className="h-4 w-4 text-slate-400" /> : <ChevronRight className="h-4 w-4 text-slate-400" />}
                      </div>
                    </button>
                    {isExpanded && (
                      <div className="border-t border-white/8 px-4 py-3 bg-slate-950/40">
                        {empRecords.length === 0 ? (
                          <p className="text-xs text-slate-500 py-2">No inspection records yet.</p>
                        ) : (
                          <div className="space-y-1.5">
                            {empRecords.map((rec) => (
                              <div key={rec.id} className="flex items-center justify-between py-1.5 px-3 bg-slate-800/50 rounded-lg">
                                <div>
                                  <div className="text-xs font-medium text-white">{rec.recordName}</div>
                                  <div className="text-[10px] text-slate-500">Created {formatDate(rec.createdAt)}</div>
                                </div>
                                <div className="text-[10px] text-slate-500">
                                  Updated {formatDate(rec.updatedAt)}
                                </div>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        )}

        {/* All Records Tab */}
        {activeTab === "records" && (
          <div className="bg-slate-900 border border-white/8 rounded-xl overflow-hidden">
            {recLoading ? (
              <div className="text-center py-8 text-slate-500 text-sm">Loading…</div>
            ) : allRecords.length === 0 ? (
              <div className="text-center py-8 text-slate-500 text-sm">No inspection records yet.</div>
            ) : (
              <table className="w-full text-xs">
                <thead>
                  <tr className="border-b border-white/8 bg-slate-800/50">
                    <th className="text-left px-4 py-2.5 text-[10px] font-bold uppercase tracking-wider text-slate-400">Employee</th>
                    <th className="text-left px-4 py-2.5 text-[10px] font-bold uppercase tracking-wider text-slate-400">Record Name</th>
                    <th className="text-left px-4 py-2.5 text-[10px] font-bold uppercase tracking-wider text-slate-400">Created</th>
                    <th className="text-left px-4 py-2.5 text-[10px] font-bold uppercase tracking-wider text-slate-400">Last Updated</th>
                  </tr>
                </thead>
                <tbody>
                  {allRecords.map((rec, i) => (
                    <tr key={rec.id} className={`border-b border-white/5 ${i % 2 === 0 ? "" : "bg-white/2"}`}>
                      <td className="px-4 py-2.5">
                        <span className="font-medium text-blue-300">{rec.employeeName ?? "—"}</span>
                      </td>
                      <td className="px-4 py-2.5 text-white">{rec.recordName}</td>
                      <td className="px-4 py-2.5 text-slate-400">{formatDate(rec.createdAt)}</td>
                      <td className="px-4 py-2.5 text-slate-400">{formatDate(rec.updatedAt)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
