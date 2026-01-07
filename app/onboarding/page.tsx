"use client"

import { useState } from "react"
import { doc, updateDoc } from "firebase/firestore"
import { db } from "@/lib/firebase"
import { useAuth } from "@/lib/auth-context"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"

export default function OnboardingPage() {
  const { user, loading } = useAuth()
  const router = useRouter()
  const [bio, setBio] = useState("")
  const [githubUsername, setGithubUsername] = useState("")
  const [saving, setSaving] = useState(false)

  if (loading) {
    return <div className="min-h-screen flex items-center justify-center">Loading...</div>
  }

  if (!user) {
    router.push("/auth/login")
    return null
  }

  const handleSave = async () => {
    setSaving(true)
    try {
      let githubData = {}

      if (githubUsername) {
        // Fetch GitHub user data
        const response = await fetch(`https://api.github.com/users/${githubUsername}`)
        if (response.ok) {
          const githubUser = await response.json()
          githubData = {
            githubUsername: githubUser.login,
            githubId: githubUser.id,
            photoURL: githubUser.avatar_url,
          }
        }
      }

      await updateDoc(doc(db, "users", user.uid), {
        bio,
        ...githubData,
        updatedAt: new Date(),
      })

      router.push("/")
    } catch (error) {
      console.error("Error saving profile:", error)
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="min-h-screen bg-background flex items-center justify-center px-4">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold mb-2">Complete Your Profile</h1>
          <p className="text-muted">Help the community learn about you</p>
        </div>

        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium mb-2">GitHub Username (optional)</label>
            <Input
              placeholder="your-github-handle"
              value={githubUsername}
              onChange={(e) => setGithubUsername(e.target.value)}
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-2">Bio</label>
            <Textarea placeholder="Tell us about yourself..." value={bio} onChange={(e) => setBio(e.target.value)} />
          </div>

          <Button onClick={handleSave} className="w-full" disabled={saving}>
            {saving ? "Saving..." : "Continue to Q Lab"}
          </Button>
        </div>
      </div>
    </div>
  )
}
