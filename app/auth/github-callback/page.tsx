"use client"

import { useEffect, useState } from "react"
import { signInWithCustomToken } from "firebase/auth"
import { auth } from "@/lib/firebase"
import { useRouter, useSearchParams } from "next/navigation"

export default function GitHubCallbackPage() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const [error, setError] = useState("")

  useEffect(() => {
    const handleCallback = async () => {
      const code = searchParams.get("code")

      if (!code) {
        setError("No authorization code received")
        return
      }

      try {
        const response = await fetch("/auth/github-oauth", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ code }),
        })

        const data = await response.json()

        if (!response.ok) {
          throw new Error(data.error || "Authentication failed")
        }

        await signInWithCustomToken(auth, data.token)
        router.push("/")
      } catch (err: any) {
        setError(err.message || "Authentication failed")
      }
    }

    handleCallback()
  }, [searchParams, router])

  return (
    <div className="min-h-screen flex items-center justify-center">
      <div className="text-center">
        {error ? (
          <div>
            <h1 className="text-2xl font-bold mb-4">Authentication Error</h1>
            <p className="text-muted mb-4">{error}</p>
            <button onClick={() => router.push("/auth/login")} className="text-primary hover:text-primary-hover">
              Back to Login
            </button>
          </div>
        ) : (
          <div>
            <h1 className="text-2xl font-bold mb-4">Authenticating...</h1>
            <p className="text-muted">Please wait while we verify your identity</p>
          </div>
        )}
      </div>
    </div>
  )
}
