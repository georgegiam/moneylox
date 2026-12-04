import { useState } from "react";
import { useAuth } from "../../contexts/AuthContext";
import Modal, {
  fieldIcon,
  ghostBtn,
  inputClass,
  labelClass,
  primaryBtn,
} from "../ui/Modal";
import { AlertTriangle, ArrowLeft, KeyRound, Lock, Mail, UserPlus } from "lucide-react";

interface SignupProps {
  open: boolean;
  onClose: () => void;
  onSwitchToLogin: () => void;
}

export default function Signup({ open, onClose, onSwitchToLogin }: SignupProps) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [verificationCode, setVerificationCode] = useState("");
  const [error, setError] = useState("");
  const [needsVerification, setNeedsVerification] = useState(false);
  const [loading, setLoading] = useState(false);
  const { signup, confirmSignup } = useAuth();

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");

    if (password !== confirmPassword) {
      setError("Passwords do not match");
      return;
    }

    if (password.length < 8) {
      setError("Password must be at least 8 characters");
      return;
    }

    setLoading(true);

    try {
      await signup(email, password);
      setNeedsVerification(true);
      setError("");
    } catch (err: any) {
      setError(err.message || "Failed to create account. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  async function handleVerification(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      await confirmSignup(email, verificationCode);
      onSwitchToLogin();
    } catch (err: any) {
      setError(err.message || "Invalid verification code. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  const errorBanner = error && (
    <div className="mb-4 flex items-start gap-2.5 rounded-xl bg-rose-50 p-3 text-sm text-rose-700 ring-1 ring-rose-600/10">
      <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
      <span>{error}</span>
    </div>
  );

  if (needsVerification) {
    return (
      <Modal
        open={open}
        onClose={onClose}
        title="Verify your email"
        subtitle={`Enter the code we sent to ${email}`}
        icon={<KeyRound className="h-5 w-5" />}
      >
        {errorBanner}

        <form onSubmit={handleVerification} className="space-y-4">
          <div>
            <label className={labelClass}>Verification code</label>
            <input
              type="text"
              inputMode="numeric"
              className="w-full rounded-xl border border-slate-200 bg-slate-50 py-3 text-center text-lg font-semibold tracking-[0.5em] text-slate-900 outline-none transition placeholder:tracking-normal placeholder:text-slate-400 focus:border-emerald-500 focus:bg-white focus:ring-4 focus:ring-emerald-500/10"
              value={verificationCode}
              onChange={(e) => setVerificationCode(e.target.value)}
              placeholder="000000"
              required
              maxLength={6}
            />
            <p className="mt-1.5 text-xs text-slate-500">
              Check your inbox for the 6 digit code.
            </p>
          </div>

          <button type="submit" className={primaryBtn} disabled={loading}>
            {loading ? "Verifying…" : "Verify email"}
          </button>
        </form>

        <button
          onClick={() => setNeedsVerification(false)}
          className="mt-4 inline-flex w-full items-center justify-center gap-1.5 text-sm font-medium text-slate-500 hover:text-slate-700"
        >
          <ArrowLeft className="h-4 w-4" />
          Go back
        </button>
      </Modal>
    );
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Create your account"
      subtitle="Start tracking your spending today"
      icon={<UserPlus className="h-5 w-5" />}
    >
      {errorBanner}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className={labelClass}>Email</label>
          <div className="relative">
            <Mail className={fieldIcon} />
            <input
              type="email"
              className={inputClass}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              autoComplete="email"
              required
            />
          </div>
        </div>

        <div>
          <label className={labelClass}>Password</label>
          <div className="relative">
            <Lock className={fieldIcon} />
            <input
              type="password"
              className={inputClass}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="At least 8 characters"
              autoComplete="new-password"
              required
            />
          </div>
        </div>

        <div>
          <label className={labelClass}>Confirm password</label>
          <div className="relative">
            <Lock className={fieldIcon} />
            <input
              type="password"
              className={inputClass}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Enter your password again"
              autoComplete="new-password"
              required
            />
          </div>
        </div>

        <button type="submit" className={primaryBtn} disabled={loading}>
          {loading ? "Creating account…" : "Create account"}
        </button>
      </form>

      <p className="mt-4 text-center text-sm text-slate-500">
        Already have an account?{" "}
        <button
          onClick={onSwitchToLogin}
          className="font-semibold text-emerald-600 hover:text-emerald-700"
        >
          Log in
        </button>
      </p>

      <div className="mt-4 border-t border-slate-100 pt-4">
        <button type="button" onClick={onClose} className={ghostBtn}>
          Continue as guest
        </button>
      </div>
    </Modal>
  );
}
