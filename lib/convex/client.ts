/**
 * Convex Client for Server-Side Operations
 *
 * This replaces Upstash Redis for workflow storage
 */

import { ConvexHttpClient } from "convex/browser";
import { api } from "../../convex/_generated/api";
import { auth } from "@clerk/nextjs/server";
import { createMemoryConvexClient } from "@/lib/stubs/memory-store";

let convexClient: ConvexHttpClient | null = null;
let memoryClient: ReturnType<typeof createMemoryConvexClient> | null = null;

function getMemoryClient(): ConvexHttpClient {
  if (!memoryClient) {
    memoryClient = createMemoryConvexClient();
  }
  return memoryClient as unknown as ConvexHttpClient;
}

/**
 * Get an unauthenticated Convex client
 * Use getAuthenticatedConvexClient() when user auth is needed
 */
export function getConvexClient(): ConvexHttpClient {
  const url = process.env.NEXT_PUBLIC_CONVEX_URL;

  if (!url) {
    return getMemoryClient();
  }

  if (!convexClient) {
    try {
      convexClient = new ConvexHttpClient(url);
    } catch (error) {
      console.error('Failed to initialize Convex client:', error);
      return getMemoryClient();
    }
  }

  return convexClient;
}

/**
 * Get an authenticated Convex client with Clerk token
 * This ensures userId is properly set in Convex context
 */
export async function getAuthenticatedConvexClient(): Promise<ConvexHttpClient> {
  const url = process.env.NEXT_PUBLIC_CONVEX_URL;

  if (!url) {
    return getMemoryClient();
  }

  const client = new ConvexHttpClient(url);

  if (process.env.CLERK_SECRET_KEY && process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY) {
    try {
      // Get Clerk auth token
      const { getToken } = await auth();
      const token = await getToken({ template: "convex" });

      // Set the authentication token
      if (token) {
        client.setAuth(token);
      } else {
        console.warn('No Clerk token available - using unauthenticated client');
      }
    } catch (error) {
      console.error('Failed to get Clerk token:', error);
      // Continue with unauthenticated client instead of throwing
    }
  }

  return client;
}

/**
 * Check if Convex is configured
 */
export function isConvexConfigured(): boolean {
  return !!process.env.NEXT_PUBLIC_CONVEX_URL;
}

// Export API for convenience
export { api };
export type { ConvexHttpClient };
