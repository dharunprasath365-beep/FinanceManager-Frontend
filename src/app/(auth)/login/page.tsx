"use client";

import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useTranslations } from "next-intl";
import { useForm } from "react-hook-form";
import { z } from "zod";

import { useAuth } from "@/components/auth/auth-provider";
import { LanguageSwitcher } from "@/components/layout/language-switcher";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { OtpChallenge } from "@/services/api";

export default function LoginPage() {
  const t = useTranslations("auth");
  const common = useTranslations("common");
  const schema = z.object({
    email: z.string().trim().email(t("invalidEmail")),
    password: z.string().min(1, t("passwordRequired")),
  });
  type FormValues = z.infer<typeof schema>;
  const {
    login,
    verifyOtp,
    loginError,
    verificationError,
    isLoggingIn,
    isVerifying,
  } = useAuth();
  const [challenge, setChallenge] = useState<OtpChallenge | null>(null);
  const [code, setCode] = useState("");
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<FormValues>({ resolver: zodResolver(schema) });

  const submitPassword = async (values: FormValues) => {
    try {
      setChallenge(await login(values));
    } catch (error) {
      // AuthProvider exposes expected request errors through the alert state below.
      if (!(error instanceof Error)) throw error;
    }
  };

  return (
    <main className="flex min-h-screen items-center justify-center bg-muted/30 p-4">
      <div className="w-full max-w-sm space-y-4">
        <div className="flex justify-end">
          <LanguageSwitcher />
        </div>
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">{t("title")}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {!challenge ? (
              <>
                <form className="space-y-4" onSubmit={handleSubmit(submitPassword)}>
                  <div className="space-y-1">
                    <label htmlFor="email" className="text-sm font-medium">
                      {t("email")}
                    </label>
                    <input
                      id="email"
                      type="email"
                      autoComplete="username"
                      className="w-full rounded-md border bg-background px-3 py-2 text-sm"
                      {...register("email")}
                    />
                    {errors.email && (
                      <p className="text-xs text-destructive">{errors.email.message}</p>
                    )}
                  </div>
                  <div className="space-y-1">
                    <label htmlFor="password" className="text-sm font-medium">
                      {t("password")}
                    </label>
                    <input
                      id="password"
                      type="password"
                      autoComplete="current-password"
                      className="w-full rounded-md border bg-background px-3 py-2 text-sm"
                      {...register("password")}
                    />
                    {errors.password && (
                      <p className="text-xs text-destructive">{errors.password.message}</p>
                    )}
                  </div>
                  {loginError && (
                    <p role="alert" className="rounded-md bg-destructive/10 p-2 text-sm text-destructive">
                      {loginError}
                    </p>
                  )}
                  <Button type="submit" className="w-full" disabled={isLoggingIn}>
                    {isLoggingIn ? common("loading") : t("continue")}
                  </Button>
                </form>
                <div className="flex items-center gap-3 text-xs text-muted-foreground">
                  <span className="h-px flex-1 bg-border" />
                  {t("or")}
                  <span className="h-px flex-1 bg-border" />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <Button variant="outline" asChild>
                    <a href="/api/v1/auth/oauth/google/authorize">{t("googleSignIn")}</a>
                  </Button>
                  <Button variant="outline" asChild>
                    <a href="/api/v1/auth/oauth/github/authorize">{t("githubSignIn")}</a>
                  </Button>
                </div>
              </>
            ) : (
              <form
                className="space-y-4"
                onSubmit={(event) => {
                  event.preventDefault();
                  void verifyOtp(challenge.challenge_id, code).catch((error: unknown) => {
                    // AuthProvider exposes expected request errors through the alert state.
                    if (!(error instanceof Error)) throw error;
                  });
                }}
              >
                <p className="text-sm text-muted-foreground">
                  {t("otpSent", { email: challenge.email })}
                </p>
                <div className="space-y-1">
                  <label htmlFor="otp" className="text-sm font-medium">
                    {t("otpCode")}
                  </label>
                  <input
                    id="otp"
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    maxLength={6}
                    pattern="[0-9]{6}"
                    required
                    value={code}
                    onChange={(event) => setCode(event.target.value.replace(/\D/g, ""))}
                    className="w-full rounded-md border bg-background px-3 py-2 text-sm"
                  />
                </div>
                {verificationError && (
                  <p role="alert" className="rounded-md bg-destructive/10 p-2 text-sm text-destructive">
                    {verificationError}
                  </p>
                )}
                <Button type="submit" className="w-full" disabled={isVerifying || code.length !== 6}>
                  {isVerifying ? common("loading") : t("verifyCode")}
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  className="w-full"
                  onClick={() => {
                    setChallenge(null);
                    setCode("");
                  }}
                >
                  {t("backToSignIn")}
                </Button>
              </form>
            )}
          </CardContent>
        </Card>
      </div>
    </main>
  );
}
