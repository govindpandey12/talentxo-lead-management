import { useState } from "react";
import {
  AlertCircle,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  ShieldCheck,
  UserCheck,
} from "lucide-react";
import { Navigate, useNavigate } from "react-router-dom";
import { BrandLogo } from "@/components/common/BrandLogo";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { DEMO_ACCOUNTS } from "@/services/authService";
import { getDefaultRouteForRole } from "@/services/roleService";
import { useAuthStore } from "@/store/useAuthStore";

export function LoginPage() {
  const navigate = useNavigate();
  const session = useAuthStore((state) => state.session);
  const login = useAuthStore((state) => state.login);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (session) {
    return <Navigate to={getDefaultRouteForRole(session.role)} replace />;
  }

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (isSubmitting) return;

    setError(null);
    if (!email.trim()) {
      setError("Please enter your email address.");
      return;
    }
    if (!password) {
      setError("Please enter your password.");
      return;
    }

    setIsSubmitting(true);
    try {
      await new Promise((resolve) => setTimeout(resolve, 120));
      const result = login(email, password);
      if (!result.ok) {
        setError(result.error);
        return;
      }
      navigate(result.landingRoute, { replace: true });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleFillAccount = (accountEmail: string, accountPassword: string) => {
    setEmail(accountEmail);
    setPassword(accountPassword);
    setError(null);
  };

  return (
    <div className="flex min-h-screen flex-col justify-between bg-background px-4 py-8 sm:px-6 lg:px-8">
      <div className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center gap-6">
        <div className="flex flex-col items-center gap-3 text-center">
          <BrandLogo showSubtitle />
        </div>

        <Card className="border-border bg-white py-6 shadow-xs">
          <CardHeader className="space-y-1 px-6">
            <CardTitle className="text-xl font-semibold tracking-tight text-foreground">
              Welcome back
            </CardTitle>
            <CardDescription className="text-sm text-muted-foreground">
              Sign in to your TalentXO workspace.
            </CardDescription>
          </CardHeader>

          <CardContent className="space-y-5 px-6">
            {error && (
              <div
                role="alert"
                className="flex items-start gap-2.5 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-900"
              >
                <AlertCircle className="mt-0.5 size-4 shrink-0 text-rose-700" />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} noValidate className="space-y-4">
              <div className="space-y-1.5">
                <label
                  htmlFor="login-email"
                  className="block text-xs font-medium text-foreground"
                >
                  Work Email
                </label>
                <input
                  id="login-email"
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (error) setError(null);
                  }}
                  placeholder="partner@talentxo.demo"
                  disabled={isSubmitting}
                  className="h-10 w-full rounded-md border border-input bg-white px-3 text-sm text-foreground placeholder:text-muted-foreground focus:border-primary focus:ring-2 focus:ring-primary/15 focus:outline-none disabled:opacity-60"
                />
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="login-password"
                  className="block text-xs font-medium text-foreground"
                >
                  Password
                </label>
                <div className="relative">
                  <input
                    id="login-password"
                    type={showPassword ? "text" : "password"}
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      if (error) setError(null);
                    }}
                    placeholder="Enter your password"
                    disabled={isSubmitting}
                    className="h-10 w-full rounded-md border border-input bg-white pr-10 pl-3 text-sm text-foreground placeholder:text-muted-foreground focus:border-primary focus:ring-2 focus:ring-primary/15 focus:outline-none disabled:opacity-60"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded p-1 text-muted-foreground hover:text-foreground focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none"
                  >
                    {showPassword ? (
                      <EyeOff className="size-4" />
                    ) : (
                      <Eye className="size-4" />
                    )}
                  </button>
                </div>
              </div>

              <Button
                type="submit"
                disabled={isSubmitting}
                className="h-10 w-full gap-2 text-sm font-medium"
              >
                {isSubmitting && <Loader2 className="size-4 animate-spin" />}
                <span>{isSubmitting ? "Signing in..." : "Sign In"}</span>
              </Button>
            </form>
          </CardContent>
        </Card>

        {/* Clearly Labelled Demo Credentials */}
        <Card className="border-border bg-white py-4">
          <CardHeader className="px-5 pb-2">
            <CardTitle className="flex items-center gap-2 text-xs font-semibold tracking-wider text-muted-foreground uppercase">
              <KeyRound className="size-3.5 text-primary" />
              <span>Demo Credentials</span>
            </CardTitle>
            <CardDescription className="text-xs">
              Role selection is determined by the demo account used to sign in.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-2.5 px-5 text-xs">
            {DEMO_ACCOUNTS.map((account) => {
              const isOps = account.role === "operations";
              return (
                <div
                  key={account.role}
                  className="flex flex-col gap-2 rounded-lg border border-border bg-muted/20 p-3 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex items-center gap-2">
                      {isOps ? (
                        <ShieldCheck className="size-3.5 shrink-0 text-primary" />
                      ) : (
                        <UserCheck className="size-3.5 shrink-0 text-primary" />
                      )}
                      <span className="font-semibold text-foreground">
                        {account.label}
                      </span>
                      <Badge variant="outline" className="text-[10px]">
                        {account.landingRoute}
                      </Badge>
                    </div>
                    <p className="break-all font-mono text-[11px] text-muted-foreground">
                      {account.email} · {account.password}
                    </p>
                  </div>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    disabled={isSubmitting}
                    onClick={() =>
                      handleFillAccount(account.email, account.password)
                    }
                    className="shrink-0"
                  >
                    Use
                  </Button>
                </div>
              );
            })}
          </CardContent>
        </Card>
      </div>

      <p className="mx-auto mt-6 max-w-md text-center text-[11px] text-muted-foreground">
        Prototype demonstration environment: local browser session management
        for evaluation only (not production-grade security).
      </p>
    </div>
  );
}
