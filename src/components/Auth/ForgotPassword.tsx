import { useState } from "react";
import { useAuth } from "../../contexts/AuthContext";
import Modal, {
  fieldIcon,
  inputClass,
  labelClass,
  primaryBtn,
} from "../ui/Modal";
import { AlertTriangle, ArrowLeft, KeyRound, Lock, Mail } from "lucide-react";

interface ForgotPasswordProps {
  open: boolean;
  onClose: () => void;
  onSwitchToLogin: () => void;
}

export default function ForgotPassword({
  open,
  onClose,
  onSwitchToLogin,
}: ForgotPasswordProps) {
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [codeSent, setCodeSent] = useState(false);
  const [loading, setLoading] = useState(false);

  const { requestPasswordReset, confirmPasswordReset } = useAuth();

  function reset() {
    setEmail("");
    setCode("");
    setPassword("");
    setConfirmPassword("");
    setError("");
    setCodeSent(false);
    setLoading(false);
  }

  function handleClose() {
    reset();
    onClose();
  }

  function backToLogin() {
    reset();
    onSwitchToLogin();
  }

  async function handleRequest(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      await requestPasswordReset(email);
      setCodeSent(true);
    } catch (err: any) {
      setError(
        err.message || "Could not send a reset code. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }

  async function handleConfirm(e: React.FormEvent) {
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
      await confirmPasswordReset(email, code, password);
      backToLogin();
    } catch (err: any) {
      setError(
        err.message || "Could not reset your password. Please try again."
      );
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

  if (codeSent) {
    return (
      <Modal
        open={open}
        onClose={handleClose}
        title="Reset your password"
        subtitle={`Enter the code we sent to ${email} and choose a new password`}
        icon={<KeyRound className="h-5 w-5" />}
      >
        {errorBanner}

        <form onSubmit={handleConfirm} className="space-y-4">
          <div>
            <label className={labelClass}>Verification code</label>
            <input
              type="text"
              inputMode="numeric"
              className="w-full rounded-xl border border-slate-200 bg-slate-50 py-3 text-center text-lg font-semibold tracking-[0.5em] text-slate-900 outline-none transition placeholder:tracking-normal placeholder:text-slate-400 focus:border-emerald-500 focus:bg-white focus:ring-4 focus:ring-emerald-500/10"
              value={code}
              onChange={(e) => setCode(e.target.value)}
              placeholder="000000"
              required
              maxLength={6}
            />
            <p className="mt-1.5 text-xs text-slate-500">
              Check your inbox for the 6 digit code.
            </p>
          </div>

          <div>
            <label className={labelClass}>New password</label>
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
            <label className={labelClass}>Confirm new password</label>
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
            {loading ? "Resetting…" : "Reset password"}
          </button>
        </form>

        <button
          onClick={() => {
            setCodeSent(false);
            setError("");
          }}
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
      onClose={handleClose}
      title="Forgot your password?"
      subtitle="Enter your email and we'll send you a reset code"
      icon={<Lock className="h-5 w-5" />}
    >
      {errorBanner}

      <form onSubmit={handleRequest} className="space-y-4">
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

        <button type="submit" className={primaryBtn} disabled={loading}>
          {loading ? "Sending code…" : "Send reset code"}
        </button>
      </form>

      <button
        onClick={backToLogin}
        className="mt-4 inline-flex w-full items-center justify-center gap-1.5 text-sm font-medium text-slate-500 hover:text-slate-700"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to log in
      </button>
    </Modal>
  );
}
