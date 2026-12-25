import React, { useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import {
  ArrowLeft,
  ArrowRight,
  BarChart3,
  Check,
  CheckCircle2,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Mail,
  ScanLine,
  ShieldCheck,
  User,
  XCircle,
} from "lucide-react";
import toast from "react-hot-toast";

import { useAuth } from "../lib/auth";
import { cn } from "../lib/utils";
import authStreaks from "../assets/auth-streaks.jpg";
import { BrandMark } from "../components/obsidian/BrandMark";
import { EnergyBackdrop } from "../components/obsidian/EnergyBackdrop";
import { GlowButton } from "../components/obsidian/GlowButton";

const REMEMBER_EMAIL_KEY = "docuscan-remember-email";

/* ------------------------------------------------------------------ */
/* Shared Obsidian Split-Screen Auth Shell                             */
/* ------------------------------------------------------------------ */
function AuthShell({ eyebrow, title, subtitle, children, footer }) {
  return (
    <div className="obsidian-scope flex min-h-screen bg-[#050505] text-[#f5f5f5]">
      {/* Left Visual Panel (Desktop) */}
      <aside className="relative hidden w-[48%] flex-col justify-between overflow-hidden border-r border-white/[0.08] p-10 lg:flex xl:w-[50%] xl:p-14">
        <EnergyBackdrop imageSrc={authStreaks} variant="auth" />

        {/* Top brand link */}
        <div className="relative z-10 flex items-center justify-between">
          <Link to="/" className="focus-visible:outline-none">
            <BrandMark size="md" />
          </Link>
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 rounded-full border border-white/[0.12] bg-black/40 px-3.5 py-1.5 text-[12px] font-medium text-neutral-300 backdrop-blur-md transition-colors hover:border-white/[0.22] hover:text-white"
          >
            <ArrowLeft size={13} /> Back to site
          </Link>
        </div>

        {/* Center/Bottom glass showcase card */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
          className="obsidian-no-css-transition relative z-10 max-w-lg rounded-2xl border border-white/[0.12] bg-[#0b0808]/65 p-7 backdrop-blur-xl"
          style={{
            boxShadow:
              "inset 0 1px 0 rgba(255,244,235,0.12), 0 30px 70px -24px rgba(0,0,0,0.85)",
          }}
        >
          <div
            aria-hidden
            className="pointer-events-none absolute inset-x-0 top-0 h-px rounded-t-2xl"
            style={{
              background:
                "linear-gradient(90deg, transparent, rgba(255,107,43,0.7), rgba(255,244,235,0.45), transparent)",
            }}
          />

          <div className="inline-flex items-center gap-2 rounded-full border border-[#ff4500]/30 bg-[#ff4500]/10 px-3 py-1 text-[10.5px] font-semibold uppercase tracking-[0.16em] text-[#ff9366]">
            <span className="h-1.5 w-1.5 rounded-full bg-[#ff4500]" />
            Document Intelligence
          </div>

          <h2 className="mt-4 text-[clamp(1.7rem,2.5vw,2.2rem)] font-semibold leading-[1.12] tracking-[-0.03em] text-white">
            Raw files in. Audited financial clarity out.
          </h2>
          <p className="mt-3 text-[14.5px] leading-relaxed text-[#bdbdbd]">
            Extract invoices, receipts, and spreadsheets, run automatic three-way
            matching, and ask your AI Copilot grounded questions in seconds.
          </p>

          <div className="mt-6 grid grid-cols-3 gap-3 border-t border-white/[0.08] pt-5">
            {[
              ["99.4%", "OCR accuracy"],
              ["94.2%", "Auto-matched"],
              ["RLS", "Isolated data"],
            ].map(([val, label]) => (
              <div key={label}>
                <p className="text-[19px] font-semibold tracking-[-0.03em] text-white">
                  {val}
                </p>
                <p className="mt-0.5 text-[11.5px] text-[#9a9a9a]">{label}</p>
              </div>
            ))}
          </div>

          <div className="mt-5 space-y-2 border-t border-white/[0.08] pt-4 text-[13px] text-neutral-300">
            {[
              [ScanLine, "PDF, OCR, Excel, CSV & JSON ingestion"],
              [ShieldCheck, "Encrypted httpOnly sessions & audit trails"],
              [BarChart3, "Evidence-backed analytics & Copilot"],
            ].map(([Icon, text]) => (
              <div key={text} className="flex items-center gap-2.5">
                <Icon size={14} className="shrink-0 text-[#ff6b2b]" />
                <span>{text}</span>
              </div>
            ))}
          </div>
        </motion.div>

        {/* Bottom subtle caption */}
        <p className="relative z-10 text-[12px] text-[#8a8a8a]">
          “Cut our monthly reconciliation from six days to under four hours.” —{" "}
          <span className="text-neutral-300">Ananya D., VP Finance</span>
        </p>
      </aside>

      {/* Right Form Panel */}
      <main className="relative flex flex-1 flex-col items-center justify-center overflow-hidden px-5 py-10 sm:px-8">
        {/* Ambient corner ember glow behind form */}
        <div
          aria-hidden
          className="pointer-events-none absolute -top-24 right-[-10%] h-[420px] w-[420px] rounded-full opacity-20 blur-[120px]"
          style={{ background: "radial-gradient(circle, #ff4500 0%, #4a1200 60%, transparent 80%)" }}
        />
        <div
          aria-hidden
          className="pointer-events-none absolute -bottom-28 left-[-10%] h-[360px] w-[360px] rounded-full opacity-15 blur-[120px]"
          style={{ background: "radial-gradient(circle, #e63900 0%, transparent 75%)" }}
        />

        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
          className="obsidian-no-css-transition relative z-10 w-full max-w-[440px]"
        >
          {/* Mobile header */}
          <div className="mb-7 flex items-center justify-between lg:hidden">
            <Link to="/">
              <BrandMark size="sm" />
            </Link>
            <Link
              to="/"
              className="inline-flex items-center gap-1 text-[12.5px] font-medium text-[#a3a3a3] hover:text-white"
            >
              <ArrowLeft size={13} /> Home
            </Link>
          </div>

          {/* Glass Auth Card */}
          <div
            className="relative overflow-hidden rounded-2xl border border-white/10 bg-[#0d0b0b]/80 p-7 backdrop-blur-xl sm:p-8"
            style={{
              boxShadow:
                "inset 0 1px 0 rgba(255,244,235,0.08), 0 32px 80px -24px rgba(0,0,0,0.9)",
            }}
          >
            <div
              aria-hidden
              className="pointer-events-none absolute inset-x-0 top-0 h-px"
              style={{
                background:
                  "linear-gradient(90deg, transparent, rgba(255,107,43,0.6), rgba(255,255,255,0.22), rgba(255,107,43,0.6), transparent)",
              }}
            />

            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#ff6b2b]">
              {eyebrow}
            </p>
            <h1 className="mt-2.5 text-[28px] font-semibold leading-[1.12] tracking-[-0.03em] text-white sm:text-[31px]">
              {title}
            </h1>
            <p className="mt-2 text-[14px] leading-relaxed text-[#a3a3a3]">
              {subtitle}
            </p>

            <div className="mt-7">{children}</div>
          </div>

          <p className="mt-6 text-center text-[13.5px] text-[#9a9a9a]">
            {footer}
          </p>
        </motion.div>
      </main>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Form Controls                                                       */
/* ------------------------------------------------------------------ */
function FieldLabel({ htmlFor, children }) {
  return (
    <label
      htmlFor={htmlFor}
      className="mb-1.5 block text-[12.5px] font-medium text-neutral-300"
    >
      {children}
    </label>
  );
}

function TextInput({
  id,
  label,
  type = "text",
  autoComplete,
  placeholder,
  value,
  onChange,
  error,
  icon: Icon,
}) {
  return (
    <div>
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <div className="relative">
        {Icon && (
          <Icon
            size={15}
            className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#808080]"
          />
        )}
        <input
          id={id}
          type={type}
          autoComplete={autoComplete}
          required
          placeholder={placeholder}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className={cn(
            "obsidian-input w-full rounded-[10px] border py-2.5 pr-3.5 text-[14.5px] transition-all",
            Icon ? "pl-10" : "pl-3.5",
            error && "obsidian-input-error"
          )}
        />
      </div>
      {error && (
        <p className="mt-1.5 text-[12.5px] font-medium text-rose-400">{error}</p>
      )}
    </div>
  );
}

function passwordScore(pw) {
  if (!pw) return 0;
  let s = 0;
  if (pw.length >= 8) s++;
  if (pw.length >= 12) s++;
  if (/[A-Z]/.test(pw) && /[a-z]/.test(pw)) s++;
  if (/\d/.test(pw)) s++;
  if (/[^A-Za-z0-9]/.test(pw)) s++;
  return Math.min(4, s);
}

function StrengthMeter({ password }) {
  const score = passwordScore(password);
  const meta = [
    { label: "Too weak", color: "#ef4444", text: "text-rose-400" },
    { label: "Weak", color: "#ef4444", text: "text-rose-400" },
    { label: "Fair — add symbols or uppercase", color: "#f59e0b", text: "text-amber-400" },
    { label: "Good", color: "#10b981", text: "text-emerald-400" },
    { label: "Strong", color: "#10b981", text: "text-emerald-400" },
  ][score];

  return (
    <div className="mt-2.5">
      <div className="flex gap-1.5">
        {[1, 2, 3, 4].map((seg) => (
          <div
            key={seg}
            className="h-1.5 flex-1 rounded-full bg-white/[0.08] overflow-hidden"
          >
            <div
              className="h-full rounded-full transition-all duration-300"
              style={{
                width: seg <= score ? "100%" : "0%",
                backgroundColor: meta.color,
                boxShadow: seg <= score ? `0 0 10px ${meta.color}66` : "none",
              }}
            />
          </div>
        ))}
      </div>
      <div className="mt-1.5 flex items-center justify-between text-[11.5px]">
        <span className={cn("font-medium", meta.text)}>{meta.label}</span>
        <span className="text-[#808080]">{password.length}/8+ chars</span>
      </div>
    </div>
  );
}

function PasswordInput({
  id,
  label,
  autoComplete,
  placeholder,
  value,
  onChange,
  error,
  showStrength,
  matchState, // "match" | "mismatch" | null
}) {
  const [show, setShow] = useState(false);

  return (
    <div>
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <div className="relative">
        <Lock
          size={15}
          className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#808080]"
        />
        <input
          id={id}
          type={show ? "text" : "password"}
          autoComplete={autoComplete}
          required
          placeholder={placeholder}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className={cn(
            "obsidian-input w-full rounded-[10px] border py-2.5 pl-10 pr-11 text-[14.5px] transition-all",
            error && "obsidian-input-error"
          )}
        />
        <button
          type="button"
          onClick={() => setShow((s) => !s)}
          aria-label={show ? "Hide password" : "Show password"}
          className="absolute right-3 top-1/2 -translate-y-1/2 rounded-md p-1 text-[#8a8a8a] transition-colors hover:text-white"
        >
          {show ? <EyeOff size={15} /> : <Eye size={15} />}
        </button>
      </div>

      {showStrength && value && <StrengthMeter password={value} />}

      {matchState === "match" && (
        <p className="mt-1.5 flex items-center gap-1.5 text-[12px] font-medium text-emerald-400">
          <CheckCircle2 size={13} /> Passwords match
        </p>
      )}
      {matchState === "mismatch" && !error && (
        <p className="mt-1.5 flex items-center gap-1.5 text-[12px] font-medium text-rose-400">
          <XCircle size={13} /> Passwords do not match yet
        </p>
      )}

      {error && (
        <p className="mt-1.5 text-[12.5px] font-medium text-rose-400">{error}</p>
      )}
    </div>
  );
}

function DarkCheckbox({ id, checked, onChange, children }) {
  return (
    <label
      htmlFor={id}
      className="group flex cursor-pointer select-none items-start gap-2.5 text-[13px] text-[#a3a3a3]"
    >
      <span className="relative mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center">
        <input
          id={id}
          type="checkbox"
          checked={checked}
          onChange={(e) => onChange(e.target.checked)}
          className="peer sr-only"
        />
        <span
          className={cn(
            "flex h-4 w-4 items-center justify-center rounded-[5px] border transition-all",
            checked
              ? "border-[#ff4500] bg-[#ff4500] text-white shadow-[0_0_12px_rgba(255,69,0,0.45)]"
              : "border-white/20 bg-white/[0.04] group-hover:border-white/35"
          )}
        >
          {checked && <Check size={11} strokeWidth={3} />}
        </span>
      </span>
      <span className="leading-snug">{children}</span>
    </label>
  );
}

/* ------------------------------------------------------------------ */
/* Login Page                                                          */
/* ------------------------------------------------------------------ */
export function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();

  const savedEmail = useMemo(() => {
    try {
      return localStorage.getItem(REMEMBER_EMAIL_KEY) || "";
    } catch {
      return "";
    }
  }, []);

  const [form, setForm] = useState({ email: savedEmail, password: "" });
  const [remember, setRemember] = useState(Boolean(savedEmail));
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});

  async function submit(e) {
    e.preventDefault();
    const errs = {};
    if (!/^\S+@\S+\.\S+$/.test(form.email)) errs.email = "Enter a valid email address";
    if (!form.password) errs.password = "Password is required";
    setErrors(errs);
    if (Object.keys(errs).length) return;

    setLoading(true);
    try {
      await login(form.email, form.password);
      try {
        if (remember) localStorage.setItem(REMEMBER_EMAIL_KEY, form.email.trim());
        else localStorage.removeItem(REMEMBER_EMAIL_KEY);
      } catch {
        /* ignore storage errors */
      }
      toast.success("Welcome back to DocuScan");
      navigate("/app", { replace: true });
    } catch (err) {
      toast.error(err.message || "Unable to sign in");
      setErrors({ form: err.message });
    } finally {
      setLoading(false);
    }
  }

  function handleForgot() {
    toast("Self-service password reset isn't enabled on this server yet. Please contact your workspace administrator.", {
      icon: "🔒",
      duration: 5000,
    });
  }

  return (
    <AuthShell
      eyebrow="DocuScan · Sign In"
      title="Welcome back"
      subtitle="Sign in to access your AI document extraction workspace."
      footer={
        <>
          Don&apos;t have an account?{" "}
          <Link
            to="/signup"
            className="font-medium text-[#ff6b2b] underline-offset-4 transition-colors hover:text-[#ff9366] hover:underline"
          >
            Create one
          </Link>
        </>
      }
    >
      <form onSubmit={submit} className="space-y-4" noValidate>
        {errors.form && (
          <div className="rounded-[10px] border border-rose-500/35 bg-rose-500/10 px-3.5 py-2.5 text-[13px] font-medium text-rose-300">
            {errors.form}
          </div>
        )}

        <TextInput
          id="login-email"
          label="Email address"
          type="email"
          autoComplete="email"
          placeholder="you@company.com"
          icon={Mail}
          value={form.email}
          error={errors.email}
          onChange={(v) => {
            setForm((f) => ({ ...f, email: v }));
            setErrors((er) => ({ ...er, email: "", form: "" }));
          }}
        />

        <PasswordInput
          id="login-password"
          label="Password"
          autoComplete="current-password"
          placeholder="••••••••"
          value={form.password}
          error={errors.password}
          onChange={(v) => {
            setForm((f) => ({ ...f, password: v }));
            setErrors((er) => ({ ...er, password: "", form: "" }));
          }}
        />

        <div className="flex items-center justify-between gap-3 pt-1">
          <DarkCheckbox
            id="remember-me"
            checked={remember}
            onChange={setRemember}
          >
            Remember me
          </DarkCheckbox>
          <button
            type="button"
            onClick={handleForgot}
            className="text-[12.5px] font-medium text-[#b5b5b5] transition-colors hover:text-[#ff6b2b]"
          >
            Forgot password?
          </button>
        </div>

        <GlowButton
          type="submit"
          size="lg"
          disabled={loading}
          className="mt-2 w-full"
        >
          {loading ? (
            <>
              <Loader2 size={16} className="animate-spin" />
              Signing in...
            </>
          ) : (
            <>
              Sign In <ArrowRight size={16} />
            </>
          )}
        </GlowButton>

        <div className="flex items-center gap-3 pt-2">
          <div className="h-px flex-1 bg-white/[0.08]" />
          <span className="text-[11px] uppercase tracking-[0.14em] text-[#7a7a7a]">
            Protected Workspace
          </span>
          <div className="h-px flex-1 bg-white/[0.08]" />
        </div>

        <p className="flex items-center justify-center gap-1.5 text-[12px] text-[#8a8a8a]">
          <ShieldCheck size={13} className="text-[#ff6b2b]" />
          Encrypted httpOnly session · Row-level isolation
        </p>
      </form>
    </AuthShell>
  );
}

/* ------------------------------------------------------------------ */
/* Signup / Register Page                                              */
/* ------------------------------------------------------------------ */
export function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: "", email: "", password: "", confirm: "" });
  const [agreed, setAgreed] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});

  const score = useMemo(() => passwordScore(form.password), [form.password]);
  const matchState = useMemo(() => {
    if (!form.confirm) return null;
    return form.password === form.confirm ? "match" : "mismatch";
  }, [form.password, form.confirm]);

  async function submit(e) {
    e.preventDefault();
    const errs = {};
    if (!form.name.trim()) errs.name = "Full name is required";
    if (!/^\S+@\S+\.\S+$/.test(form.email)) errs.email = "Enter a valid work email";
    if (form.password.length < 8) errs.password = "Must be at least 8 characters";
    else if (score < 2) errs.password = "Too weak — add length, numbers, or symbols";
    if (form.password !== form.confirm) errs.confirm = "Passwords do not match";
    if (!agreed) errs.terms = "Please accept the terms and privacy policy to continue";
    setErrors(errs);
    if (Object.keys(errs).length) return;

    setLoading(true);
    try {
      await register(form.name.trim(), form.email, form.password);
      toast.success("Account created — launching your workspace");
      navigate("/app", { replace: true });
    } catch (err) {
      toast.error(err.message || "Unable to create account");
      setErrors({ form: err.message });
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthShell
      eyebrow="DocuScan · New Workspace"
      title="Create your account"
      subtitle="Provision a private, isolated workspace in seconds."
      footer={
        <>
          Already have an account?{" "}
          <Link
            to="/login"
            className="font-medium text-[#ff6b2b] underline-offset-4 transition-colors hover:text-[#ff9366] hover:underline"
          >
            Sign in
          </Link>
        </>
      }
    >
      <form onSubmit={submit} className="space-y-4" noValidate>
        {errors.form && (
          <div className="rounded-[10px] border border-rose-500/35 bg-rose-500/10 px-3.5 py-2.5 text-[13px] font-medium text-rose-300">
            {errors.form}
          </div>
        )}

        <TextInput
          id="signup-name"
          label="Full name"
          autoComplete="name"
          placeholder="e.g. Rahul Sharma"
          icon={User}
          value={form.name}
          error={errors.name}
          onChange={(v) => {
            setForm((f) => ({ ...f, name: v }));
            setErrors((er) => ({ ...er, name: "", form: "" }));
          }}
        />

        <TextInput
          id="signup-email"
          label="Work email"
          type="email"
          autoComplete="email"
          placeholder="you@company.com"
          icon={Mail}
          value={form.email}
          error={errors.email}
          onChange={(v) => {
            setForm((f) => ({ ...f, email: v }));
            setErrors((er) => ({ ...er, email: "", form: "" }));
          }}
        />

        <PasswordInput
          id="signup-password"
          label="Password"
          autoComplete="new-password"
          placeholder="At least 8 characters"
          value={form.password}
          error={errors.password}
          showStrength
          onChange={(v) => {
            setForm((f) => ({ ...f, password: v }));
            setErrors((er) => ({ ...er, password: "", form: "" }));
          }}
        />

        <PasswordInput
          id="signup-confirm"
          label="Confirm password"
          autoComplete="new-password"
          placeholder="Re-enter your password"
          value={form.confirm}
          error={errors.confirm}
          matchState={matchState}
          onChange={(v) => {
            setForm((f) => ({ ...f, confirm: v }));
            setErrors((er) => ({ ...er, confirm: "", form: "" }));
          }}
        />

        <div className="pt-1">
          <DarkCheckbox
            id="signup-terms"
            checked={agreed}
            onChange={(checked) => {
              setAgreed(checked);
              if (checked) setErrors((er) => ({ ...er, terms: "" }));
            }}
          >
            I agree to the{" "}
            <a
              href="/#contact"
              className="text-neutral-200 underline underline-offset-2 hover:text-[#ff6b2b]"
            >
              Terms of Service
            </a>{" "}
            and{" "}
            <a
              href="/#contact"
              className="text-neutral-200 underline underline-offset-2 hover:text-[#ff6b2b]"
            >
              Privacy Policy
            </a>
            .
          </DarkCheckbox>
          {errors.terms && (
            <p className="mt-1.5 text-[12.5px] font-medium text-rose-400">
              {errors.terms}
            </p>
          )}
        </div>

        <GlowButton
          type="submit"
          size="lg"
          disabled={loading}
          className="mt-2 w-full"
        >
          {loading ? (
            <>
              <Loader2 size={16} className="animate-spin" />
              Creating account...
            </>
          ) : (
            <>
              Create Account <ArrowRight size={16} />
            </>
          )}
        </GlowButton>

        <p className="flex items-center justify-center gap-1.5 pt-1 text-[12px] text-[#8a8a8a]">
          <ShieldCheck size={13} className="text-[#ff6b2b]" />
          Row-level security enforced by default
        </p>
      </form>
    </AuthShell>
  );
}
