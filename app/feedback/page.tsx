"use client"

import type React from "react"
import { useState } from "react"
import { useAuth } from "@/lib/auth-context"
import { collection, addDoc, Timestamp } from "firebase/firestore"
import { db } from "@/lib/firebase"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Card } from "@/components/ui/card"

export default function FeedbackPage() {
  const { user } = useAuth()
  const [subject, setSubject] = useState("")
  const [message, setMessage] = useState("")
  const [category, setCategory] = useState("general")
  const [loading, setLoading] = useState(false)
  const [submitted, setSubmitted] = useState(false)
  const [error, setError] = useState("")

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError("")

    try {
      await addDoc(collection(db, "feedback"), {
        userId: user?.uid || "anonymous",
        userEmail: user?.email || "anonymous",
        subject,
        message,
        category,
        createdAt: Timestamp.now(),
        status: "pending",
      })

      setSubmitted(true)
      setSubject("")
      setMessage("")
      setCategory("general")
    } catch (err: any) {
      setError(err.message || "Failed to submit feedback")
    } finally {
      setLoading(false)
    }
  }

  if (submitted) {
    return (
      <div className="min-h-screen flex items-center justify-center animate-fade-slide-in">
        <Card className="tile-green rounded-2xl p-12 depth-card text-center max-w-md">
          <div className="text-6xl mb-6">✓</div>
          <h2 className="text-3xl font-bold mb-4 text-green-300">Thank You!</h2>
          <p className="text-foreground/70 mb-6">
            Your feedback has been submitted successfully. We appreciate your input and will review it shortly.
          </p>
          <Button
            onClick={() => setSubmitted(false)}
            className="bg-gradient-to-r from-green-600 to-cyan-600 hover:from-green-700 hover:to-cyan-700"
          >
            Submit Another
          </Button>
        </Card>
      </div>
    )
  }

  return (
    <div className="min-h-screen">
      <div className="max-w-3xl mx-auto px-4 py-12 animate-fade-slide-in">
        <h1 className="text-5xl font-bold mb-4 bg-gradient-to-r from-green-400 via-cyan-400 to-purple-400 bg-clip-text text-transparent">
          Share Your Feedback
        </h1>
        <p className="text-foreground/70 mb-8 text-lg">
          Help us improve Q Lab by sharing your thoughts, suggestions, or reporting issues.
        </p>

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Category Selection */}
          <div className="tile-purple rounded-2xl p-6 depth-card animate-fade-slide-up stagger-1">
            <h2 className="text-xl font-bold mb-4 text-purple-300">Feedback Category</h2>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              {[
                { value: "general", label: "General", icon: "💬" },
                { value: "bug", label: "Bug Report", icon: "🐛" },
                { value: "feature", label: "Feature Request", icon: "✨" },
                { value: "improvement", label: "Improvement", icon: "🚀" },
              ].map((cat) => (
                <button
                  key={cat.value}
                  type="button"
                  onClick={() => setCategory(cat.value)}
                  className={`p-4 rounded-xl text-center transition-all duration-300 ${
                    category === cat.value
                      ? "bg-gradient-to-r from-purple-600 to-pink-600 text-white scale-105"
                      : "bg-white/10 border border-white/20 hover:bg-white/20"
                  }`}
                >
                  <div className="text-2xl mb-2">{cat.icon}</div>
                  <div className="text-sm font-medium">{cat.label}</div>
                </button>
              ))}
            </div>
          </div>

          {/* Feedback Form */}
          <div className="tile-cyan rounded-2xl p-6 depth-card animate-fade-slide-up stagger-2">
            <h2 className="text-xl font-bold mb-4 text-cyan-300">Your Message</h2>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-2">Subject</label>
                <Input
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  placeholder="Brief summary of your feedback"
                  required
                  className="bg-white/10 backdrop-blur-sm border-white/20"
                />
              </div>

              <div>
                <label className="block text-sm font-medium mb-2">Message</label>
                <Textarea
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Please provide as much detail as possible..."
                  rows={6}
                  required
                  className="bg-white/10 backdrop-blur-sm border-white/20"
                />
              </div>
            </div>
          </div>

          {error && <div className="tile-orange rounded-xl p-4 text-red-300">{error}</div>}

          <Button
            type="submit"
            disabled={loading}
            className="w-full py-4 text-lg bg-gradient-to-r from-green-600 to-cyan-600 hover:from-green-700 hover:to-cyan-700 transition-all duration-300 hover:scale-105 animate-fade-slide-up stagger-3"
          >
            {loading ? "Submitting..." : "Submit Feedback"}
          </Button>
        </form>
      </div>
    </div>
  )
}
