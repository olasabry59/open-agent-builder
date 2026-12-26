"use client";

import React from "react";
import {
  useQuery as useConvexQuery,
  useMutation as useConvexMutation,
} from "convex/react";
import {
  useUser as useClerkUser,
  SignedIn as ClerkSignedIn,
  SignedOut as ClerkSignedOut,
  SignInButton as ClerkSignInButton,
  UserButton as ClerkUserButton,
} from "@clerk/nextjs";

export const isClerkEnabled = Boolean(process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY);
export const isConvexEnabled = Boolean(process.env.NEXT_PUBLIC_CONVEX_URL);

const LOCAL_USER = {
  id: "local-user",
  fullName: "Local User",
  firstName: "Local",
  primaryEmailAddress: { emailAddress: "local@localhost" },
};

function useStubQuery(_query: any, _args?: any): any {
  return undefined;
}

function useStubMutation(_mutation: any): (...args: any[]) => Promise<any> {
  return async () => ({ success: false, message: "Convex is not configured" });
}

function useStubUser() {
  return {
    isLoaded: true,
    isSignedIn: true,
    user: LOCAL_USER,
  };
}

// Env flags are static at build/module load time, so hook selection is stable per session.
export const useQuery: typeof useConvexQuery = isConvexEnabled
  ? useConvexQuery
  : (useStubQuery as typeof useConvexQuery);

export const useMutation: typeof useConvexMutation = isConvexEnabled
  ? useConvexMutation
  : (useStubMutation as typeof useConvexMutation);

export const useUser: typeof useClerkUser = isClerkEnabled
  ? useClerkUser
  : (useStubUser as unknown as typeof useClerkUser);

export function SignedIn({ children }: { children: React.ReactNode }) {
  if (isClerkEnabled) {
    return <ClerkSignedIn>{children}</ClerkSignedIn>;
  }
  return <>{children}</>;
}

export function SignedOut({ children }: { children: React.ReactNode }) {
  if (isClerkEnabled) {
    return <ClerkSignedOut>{children}</ClerkSignedOut>;
  }
  return null;
}

export function SignInButton(props: React.ComponentProps<typeof ClerkSignInButton>) {
  if (isClerkEnabled) {
    return <ClerkSignInButton {...props} />;
  }
  return <>{props.children}</>;
}

export function UserButton(props: React.ComponentProps<typeof ClerkUserButton>) {
  if (isClerkEnabled) {
    return <ClerkUserButton {...props} />;
  }
  return (
    <div
      className="w-32 h-32 rounded-full bg-black-alpha-6 border border-border-faint flex items-center justify-center text-label-small text-accent-black font-medium select-none"
      title="Local Mode"
    >
      L
    </div>
  );
}
