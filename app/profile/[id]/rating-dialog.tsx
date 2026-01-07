"use client"

import { useState } from "react"
import { submitTrustScore } from "@/lib/trust-score-service"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"

interface RatingDialogProps {
  raterId: string
  ratedUserId: string
  onSuccess?: () => void
}

export function RatingDialog({ raterId, ratedUserId, onSuccess }: RatingDialogProps) {
  const [rating, setRating] = useState(0)
  const [comment, setComment] = useState("")
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState("")

  const handleSubmit = async () => {
    if (rating === 0) return

    setSubmitting(true)
    setError("")

    try {
      await submitTrustScore(raterId, ratedUserId, rating, comment)
      setRating(0)
      setComment("")
      onSuccess?.()
    } catch (err: any) {
      setError(err.message || "Failed to submit rating")
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Card className="p-6">
      <h3 className="font-bold mb-4">Rate This User</h3>
      <div className="space-y-4">
        <div>
          <label className="block text-sm font-medium mb-2">Rating (1-5 stars)</label>
          <div className="flex gap-2">
            {[1, 2, 3, 4, 5].map((star) => (
              <button
                key={star}
                onClick={() => setRating(star)}
                className={`text-4xl transition-colors ${
                  rating >= star ? "text-yellow-400" : "text-gray-400 hover:text-yellow-300"
                }`}
                type="button"
              >
                ★
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium mb-2">Comment (optional)</label>
          <textarea
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            placeholder="Share your experience..."
            className="w-full p-3 border border-border rounded-lg bg-transparent text-foreground"
            rows={3}
          />
        </div>

        {error && <p className="text-red-500 text-sm">{error}</p>}

        <Button onClick={handleSubmit} disabled={rating === 0 || submitting} className="w-full">
          {submitting ? "Submitting..." : "Submit Rating"}
        </Button>
      </div>
    </Card>
  )
}
