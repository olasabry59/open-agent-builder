import Link from 'next/link'
import { SignUp } from '@clerk/nextjs'

export default function SignUpPage() {
  if (!process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background-base p-24">
        <div className="max-w-md text-center bg-accent-white border border-border-faint rounded-12 p-32">
          <h1 className="text-title-h4 text-accent-black mb-12">Local Mode Active</h1>
          <p className="text-body-medium text-black-alpha-48 mb-20">
            Authentication is disabled because Clerk environment variables are not configured.
          </p>
          <Link
            href="/"
            className="inline-block px-20 py-10 bg-heat-100 hover:bg-heat-200 text-white rounded-8 text-body-medium font-medium transition-all"
          >
            Back to Open Agent Builder
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-background-base">
      <SignUp
        appearance={{
          elements: {
            rootBox: "mx-auto",
            card: "shadow-lg",
          }
        }}
        routing="path"
        path="/sign-up"
        redirectUrl="/workflows"
        signInUrl="/sign-in"
      />
    </div>
  )
}
