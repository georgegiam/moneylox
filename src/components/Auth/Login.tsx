import { useState } from "react";
import { useAuth } from "../../contexts/AuthContext";
import Modal, {
  fieldIcon,
  ghostBtn,
  inputClass,
  labelClass,
  primaryBtn,
} from "../ui/Modal";
import { AlertTriangle, Lock, Mail, Wallet } from "lucide-react";

interface LoginProps {
  open: boolean;
  onClose: () => void;
  onSwitchToSignup: () => void;
  onSwitchToForgot: () => void;
}

export default function Login({
  open,
  onClose,
  onSwitchToSignup,
  onSwitchToForgot,
}: LoginProps) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      await login(email, password);
      onClose();
    } catch (err: any) {
      setError(
        err.message || "Failed to login. Please check your credentials."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Welcome back"
      subtitle="Log in to track your spending"
      icon={<Wallet className="h-5 w-5" />}
    >
      {error && (
        <div className="mb-4 flex items-start gap-2.5 rounded-xl bg-rose-50 p-3 text-sm text-rose-700 ring-1 ring-rose-600/10">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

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
          <div className="mb-1.5 flex items-center justify-between">
            <label className={labelClass + " mb-0"}>Password</label>
            <button
              type="button"
              onClick={onSwitchToForgot}
              className="text-sm font-medium text-emerald-600 hover:text-emerald-700"
            >
              Forgot password?
            </button>
          </div>
          <div className="relative">
            <Lock className={fieldIcon} />
            <input
              type="password"
              className={inputClass}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter your password"
              autoComplete="current-password"
              required
            />
          </div>
        </div>

        <button type="submit" className={primaryBtn} disabled={loading}>
          {loading ? "Logging in…" : "Log in"}
        </button>
      </form>

      <p className="mt-4 text-center text-sm text-slate-500">
        Don't have an account?{" "}
        <button
          onClick={onSwitchToSignup}
          className="font-semibold text-emerald-600 hover:text-emerald-700"
        >
          Sign up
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
