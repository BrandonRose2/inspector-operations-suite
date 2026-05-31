import { useState, useEffect } from "react";
import { useLocation } from "wouter";
import { trpc } from "@/lib/trpc";
import { Building2, Lock, User, Eye, EyeOff, ChevronDown } from "lucide-react";

export default function Login() {
  const [, setLocation] = useLocation();
  const [mode, setMode] = useState<"login" | "register">("login");
  const [selectedName, setSelectedName] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [nameDropdownOpen, setNameDropdownOpen] = useState(false);

  const { data: employeeList = [] } = trpc.employee.getEmployeeList.useQuery();
  const { data: session, isLoading: sessionLoading } = trpc.employee.me.useQuery();

  const { data: checkData, refetch: checkRegistered } = trpc.employee.checkRegistered.useQuery(
    { name: selectedName },
    { enabled: false }
  );

  const loginMutation = trpc.employee.login.useMutation({
    onSuccess: () => setLocation("/"),
    onError: (e) => setError(e.message),
  });

  const registerMutation = trpc.employee.register.useMutation({
    onSuccess: () => setLocation("/"),
    onError: (e) => setError(e.message),
  });

  // Redirect if already logged in
  useEffect(() => {
    if (!sessionLoading && session) {
      setLocation("/");
    }
  }, [session, sessionLoading, setLocation]);

  // When name is selected, check if registered to auto-switch mode
  useEffect(() => {
    if (selectedName) {
      checkRegistered().then((res) => {
        if (res.data) {
          setMode(res.data.registered ? "login" : "register");
        }
      });
    }
    setError("");
    setPassword("");
    setConfirmPassword("");
  }, [selectedName]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (!selectedName) { setError("Please select your name."); return; }
    if (!password) { setError("Please enter a password."); return; }

    if (mode === "register") {
      if (password.length < 6) { setError("Password must be at least 6 characters."); return; }
      if (password !== confirmPassword) { setError("Passwords do not match."); return; }
      registerMutation.mutate({ name: selectedName, password });
    } else {
      loginMutation.mutate({ name: selectedName, password });
    }
  };

  const isLoading = loginMutation.isPending || registerMutation.isPending;

  if (sessionLoading) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center">
        <div className="w-6 h-6 border-2 border-blue-400 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center p-4">
      {/* Logo / Header */}
      <div className="mb-8 text-center">
        <div className="flex items-center justify-center gap-2 mb-3">
          <Building2 className="h-8 w-8 text-blue-400" />
          <span className="text-2xl font-bold text-white tracking-wide">ApartmentCorp</span>
        </div>
        <h1 className="text-sm font-semibold uppercase tracking-widest text-blue-300/70">
          Inspector Operations Suite
        </h1>
      </div>

      {/* Card */}
      <div className="w-full max-w-sm bg-slate-900 border border-white/10 rounded-2xl shadow-2xl p-7">
        <h2 className="text-lg font-bold text-white mb-1">
          {mode === "login" ? "Welcome Back" : "Create Your Account"}
        </h2>
        <p className="text-xs text-slate-400 mb-6">
          {mode === "login"
            ? "Sign in to access your inspection records."
            : "First time? Set a password to get started."}
        </p>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Name dropdown */}
          <div>
            <label className="block text-[10px] font-bold uppercase tracking-wider text-blue-300/70 mb-1.5">
              Your Name
            </label>
            <div className="relative">
              <User className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-500 pointer-events-none z-10" />
              <button
                type="button"
                onClick={() => setNameDropdownOpen(v => !v)}
                className="w-full flex items-center justify-between pl-9 pr-3 py-2.5 bg-slate-800 border border-white/10 rounded-lg text-sm text-left focus:outline-none focus:border-blue-400/60 transition-all hover:border-white/20"
              >
                <span className={selectedName ? "text-white" : "text-slate-500"}>
                  {selectedName || "Select your name…"}
                </span>
                <ChevronDown className={`h-4 w-4 text-slate-400 transition-transform ${nameDropdownOpen ? "rotate-180" : ""}`} />
              </button>
              {nameDropdownOpen && (
                <div className="absolute z-50 top-full left-0 right-0 mt-1 bg-slate-800 border border-white/15 rounded-xl shadow-2xl max-h-52 overflow-y-auto">
                  {employeeList.map((name) => (
                    <button
                      key={name}
                      type="button"
                      onClick={() => { setSelectedName(name); setNameDropdownOpen(false); }}
                      className={`w-full text-left px-4 py-2 text-sm transition-colors hover:bg-blue-600/20 ${
                        selectedName === name ? "text-blue-300 bg-blue-600/10" : "text-white"
                      }`}
                    >
                      {name}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Password */}
          <div>
            <label className="block text-[10px] font-bold uppercase tracking-wider text-blue-300/70 mb-1.5">
              Password
            </label>
            <div className="relative">
              <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-500 pointer-events-none" />
              <input
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={(e) => { setPassword(e.target.value); setError(""); }}
                placeholder="Enter your password"
                className="w-full pl-9 pr-10 py-2.5 bg-slate-800 border border-white/10 rounded-lg text-sm text-white placeholder-slate-500 focus:outline-none focus:border-blue-400/60 transition-all"
                autoComplete={mode === "register" ? "new-password" : "current-password"}
              />
              <button
                type="button"
                onClick={() => setShowPassword(v => !v)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white transition-colors"
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          {/* Confirm password (register only) */}
          {mode === "register" && (
            <div>
              <label className="block text-[10px] font-bold uppercase tracking-wider text-blue-300/70 mb-1.5">
                Confirm Password
              </label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-500 pointer-events-none" />
                <input
                  type={showPassword ? "text" : "password"}
                  value={confirmPassword}
                  onChange={(e) => { setConfirmPassword(e.target.value); setError(""); }}
                  placeholder="Re-enter your password"
                  className="w-full pl-9 pr-4 py-2.5 bg-slate-800 border border-white/10 rounded-lg text-sm text-white placeholder-slate-500 focus:outline-none focus:border-blue-400/60 transition-all"
                  autoComplete="new-password"
                />
              </div>
            </div>
          )}

          {/* Error */}
          {error && (
            <div className="text-xs text-red-400 bg-red-500/10 border border-red-500/20 rounded-lg px-3 py-2">
              {error}
            </div>
          )}

          {/* Submit */}
          <button
            type="submit"
            disabled={isLoading || !selectedName}
            className="w-full py-2.5 bg-blue-600 hover:bg-blue-500 disabled:opacity-50 disabled:cursor-not-allowed text-white text-sm font-semibold rounded-lg transition-all active:scale-[0.98]"
          >
            {isLoading
              ? "Please wait…"
              : mode === "login" ? "Sign In" : "Create Account & Sign In"}
          </button>
        </form>

        {/* Toggle mode */}
        {selectedName && (
          <div className="mt-4 text-center">
            <button
              type="button"
              onClick={() => { setMode(m => m === "login" ? "register" : "login"); setError(""); }}
              className="text-xs text-slate-400 hover:text-blue-300 transition-colors underline underline-offset-2"
            >
              {mode === "login"
                ? "Don't have a password yet? Register here"
                : "Already have a password? Sign in"}
            </button>
          </div>
        )}
      </div>

      {/* Admin link */}
      <div className="mt-6">
        <a
          href="/admin"
          className="text-xs text-slate-600 hover:text-slate-400 transition-colors"
        >
          Admin Portal →
        </a>
      </div>
    </div>
  );
}
