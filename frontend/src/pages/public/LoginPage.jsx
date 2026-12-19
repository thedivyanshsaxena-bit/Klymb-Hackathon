import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { AlertTriangle, Lock, Mail } from "lucide-react";
import AuthLayout from "../../layouts/AuthLayout";
import { Button, Input } from "../../components/ui";
import { getRoleHomePath, useAuth } from "../../context/AuthContext";
import { useToast } from "../../context/ToastContext";
import { getApiErrorMessage } from "../../services/api";

// Local college-project demo accounts created by `npm run db:seed`
const DEMO_ACCOUNTS = [
  {
    label: "Patient",
    email: "patient@mediqueue.demo",
    password: "Patient@1234",
  },
  {
    label: "Receptionist",
    email: "reception@mediqueue.demo",
    password: "Reception@1234",
  },
  {
    label: "Doctor (General)",
    email: "ananya.sharma@mediqueue.demo",
    password: "Doctor@1234",
  },
  {
    label: "Doctor (Cardiology)",
    email: "rohan.mehta@mediqueue.demo",
    password: "Doctor@1234",
  },
  {
    label: "Admin",
    email: "admin@mediqueue.demo",
    password: "Admin@1234",
  },
];

export default function LoginPage() {
  const { login } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");
    setSubmitting(true);

    try {
      const user = await login({ email: email.trim(), password });
      showToast({
        title: `Welcome back, ${user.fullName}`,
        message: `Signed in as ${user.role}.`,
        type: "success",
      });

      const fromPath = location.state?.from?.pathname;
      const target = fromPath || getRoleHomePath(user.role);
      navigate(target, { replace: true });
    } catch (err) {
      setError(getApiErrorMessage(err, "Unable to sign in. Please check your credentials."));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthLayout
      title="Sign in to MediQueue"
      subtitle="Access your patient, receptionist, doctor, or admin workspace."
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-xl border border-rose-200 dark:border-rose-900/60 bg-rose-50 dark:bg-rose-950/30 p-3 text-xs text-rose-700 dark:text-rose-300"
          >
            <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        <Input
          label="Email Address"
          type="email"
          icon={Mail}
          placeholder="you@example.com"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          autoComplete="email"
          required
        />

        <Input
          label="Password"
          type="password"
          icon={Lock}
          placeholder="Enter your password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          autoComplete="current-password"
          required
        />

        <Button type="submit" loading={submitting} className="w-full" size="lg">
          Sign In
        </Button>

        <p className="text-center text-xs text-muted pt-1">
          New patient?{" "}
          <Link
            to="/register"
            className="font-semibold text-primary hover:underline"
          >
            Create an account
          </Link>
        </p>

        <div className="rounded-xl bg-surface-muted/70 border border-subtle p-3.5 text-xs text-muted space-y-2.5">
          <div>
            <p className="font-semibold text-main">
              Quick-Fill Demo Accounts (local testing after <code>npm run db:seed</code>)
            </p>
            <p className="text-[11px] mt-0.5">
              Click any role below to auto-fill email and password, then click Sign In.
            </p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
            {DEMO_ACCOUNTS.map((acct) => (
              <button
                key={acct.email}
                type="button"
                onClick={() => {
                  setEmail(acct.email);
                  setPassword(acct.password);
                  setError("");
                }}
                className="text-left rounded-lg border border-subtle bg-surface px-2.5 py-2 hover:border-primary/50 hover:bg-primary-soft/40 transition focus:outline-none focus:ring-2 focus:ring-primary/30"
              >
                <span className="block font-semibold text-main text-[11px]">
                  {acct.label}
                </span>
                <span className="block text-[10px] text-muted truncate">
                  {acct.email}
                </span>
              </button>
            ))}
          </div>
        </div>
      </form>
    </AuthLayout>
  );
}
