"use client";

import { createContext, useCallback, useContext, useMemo, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import {
  ApiError,
  authApi,
  type AdminUser,
  type LoginPayload,
  type OtpChallenge,
} from "@/services/api";

type AuthContextValue = {
  admin: AdminUser | undefined;
  isLoading: boolean;
  isAuthenticated: boolean;
  loginError: string | null;
  verificationError: string | null;
  isLoggingIn: boolean;
  isVerifying: boolean;
  login: (payload: LoginPayload) => Promise<OtpChallenge>;
  verifyOtp: (challengeId: string, code: string) => Promise<void>;
  logout: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const queryClient = useQueryClient();

  const query = useQuery({
    queryKey: ["auth", "me"],
    queryFn: authApi.me,
    retry: false,
    staleTime: 5 * 60 * 1000,
  });

  const loginMutation = useMutation({
    mutationFn: authApi.login,
  });

  const verifyMutation = useMutation({
    mutationFn: ({ challengeId, code }: { challengeId: string; code: string }) =>
      authApi.verifyLogin(challengeId, code),
    onSuccess: (result) => {
      queryClient.setQueryData(["auth", "me"], result.admin);
      router.replace("/dashboard");
    },
  });

  const logoutMutation = useMutation({
    mutationFn: authApi.logout,
    onSettled: () => {
      queryClient.clear();
      router.replace("/login");
    },
  });

  const login = useCallback(
    async (payload: LoginPayload) => {
      return loginMutation.mutateAsync(payload);
    },
    [loginMutation],
  );

  const verifyOtp = useCallback(
    async (challengeId: string, code: string) => {
      await verifyMutation.mutateAsync({ challengeId, code });
    },
    [verifyMutation],
  );

  const logout = useCallback(async () => {
    await logoutMutation.mutateAsync().catch(() => undefined);
  }, [logoutMutation]);

  const value = useMemo<AuthContextValue>(
    () => ({
      admin: query.data,
      isLoading: query.isPending,
      isAuthenticated: query.isSuccess && Boolean(query.data),
      loginError: errorMessage(loginMutation.error),
      verificationError: errorMessage(verifyMutation.error),
      isLoggingIn: loginMutation.isPending,
      isVerifying: verifyMutation.isPending,
      login,
      verifyOtp,
      logout,
    }),
    [
      query.data,
      query.isPending,
      query.isSuccess,
      loginMutation.error,
      loginMutation.isPending,
      verifyMutation.error,
      verifyMutation.isPending,
      login,
      verifyOtp,
      logout,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

function errorMessage(error: unknown): string | null {
  if (error instanceof ApiError) return error.message;
  if (error instanceof Error) return error.message;
  return null;
}

export function useAuth() {
  const value = useContext(AuthContext);
  if (!value) throw new Error("useAuth must be used inside AuthProvider");
  return value;
}
