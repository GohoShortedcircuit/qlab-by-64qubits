"use client"

import { useEffect, useState } from "react"
import { useAuth } from "@/lib/auth-context"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import Link from "next/link"
import { getDoc, doc } from "firebase/firestore"
import { db } from "@/lib/firebase"
import type { Solution, UserProfile, Project } from "@/lib/types"
import {
  getSolution,
  getProject,
  toggleSolutionLike,
  isSolutionLikedByUser,
  rateSolution,
  getUserSolutionRating,
  getSolutionComments,
  addSolutionComment,
  deleteSolution,
} from "@/lib/social-service"

export default function SolutionDetailPage({
  params,
}: {
  params: Promise<{ id: string; solutionId: string }>
}) {
  const { user } = useAuth()
  const router = useRouter()

  const [challengeId, setChallengeId] = useState<string | null>(null)
  const [solutionId, setSolutionId] = useState<string | null>(null)
  const [solution, setSolution] = useState<Solution | null>(null)
  const [challenge, setChallenge] = useState<Project | null>(null)
  const [creator, setCreator] = useState<UserProfile | null>(null)
  const [liked, setLiked] = useState(false)
  const [userRating, setUserRating] = useState<number | null>(null)
  const [comments, setComments] = useState<any[]>([])
  const [newComment, setNewComment] = useState("")
  const [loading, setLoading] = useState(true)
  const [submittingComment, setSubmittingComment] = useState(false)
  const [submittingRating, setSubmittingRating] = useState(false)
  const [deleting, setDeleting] = useState(false)

  useEffect(() => {
    const init = async () => {
      const resolvedParams = await params
      setChallengeId(resolvedParams.id)
      setSolutionId(resolvedParams.solutionId)
    }
    init()
  }, [params])

  useEffect(() => {
    if (!challengeId || !solutionId) return

    const loadData = async () => {
      try {
        const [solutionData, challengeData] = await Promise.all([getSolution(solutionId), getProject(challengeId)])

        if (solutionData) {
          setSolution(solutionData)

          const creatorDoc = await getDoc(doc(db, "users", solutionData.userId))
          if (creatorDoc.exists()) {
            setCreator(creatorDoc.data() as UserProfile)
          }

          if (user) {
            const [isLiked, rating] = await Promise.all([
              isSolutionLikedByUser(user.uid, solutionId),
              getUserSolutionRating(user.uid, solutionId),
            ])
            setLiked(isLiked)
            setUserRating(rating)
          }

          const solutionComments = await getSolutionComments(solutionId)
          setComments(solutionComments)
        }

        if (challengeData) {
          setChallenge(challengeData)
        }
      } catch (error) {
        console.error("Error loading solution:", error)
      } finally {
        setLoading(false)
      }
    }

    loadData()
  }, [challengeId, solutionId, user])

  const handleLike = async () => {
    if (!user || !solutionId) return
    try {
      const newLikedState = await toggleSolutionLike(user.uid, solutionId)
      setLiked(newLikedState)
      const updated = await getSolution(solutionId)
      if (updated) setSolution(updated)
    } catch (error) {
      console.error("Error toggling like:", error)
    }
  }

  const handleRating = async (rating: number) => {
    if (!user || !solutionId) return
    setSubmittingRating(true)
    try {
      await rateSolution(user.uid, solutionId, rating)
      setUserRating(rating)
      const updated = await getSolution(solutionId)
      if (updated) setSolution(updated)
    } catch (error) {
      console.error("Error rating solution:", error)
    } finally {
      setSubmittingRating(false)
    }
  }

  const handleAddComment = async () => {
    if (!user || !solutionId || !newComment.trim()) return
    setSubmittingComment(true)
    try {
      await addSolutionComment(solutionId, user.uid, newComment)
      setNewComment("")
      const updatedComments = await getSolutionComments(solutionId)
      setComments(updatedComments)
    } catch (error) {
      console.error("Error adding comment:", error)
    } finally {
      setSubmittingComment(false)
    }
  }

  const handleDelete = async () => {
    if (!user || !solution || solution.userId !== user.uid) return
    if (!confirm("Delete this solution? This cannot be undone.")) return

    setDeleting(true)
    try {
      await deleteSolution(solutionId!)
      router.push(`/challenges/${challengeId}`)
    } catch (error) {
      console.error("Error deleting solution:", error)
      alert("Failed to delete solution")
      setDeleting(false)
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-pulse text-xl">Loading solution...</div>
      </div>
    )
  }

  if (!solution) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Card className="tile-pink p-8 text-center depth-card">
          <p className="text-red-400 mb-4">Solution not found</p>
          <Link href={`/challenges/${challengeId}`}>
            <Button>Back to Challenge</Button>
          </Link>
        </Card>
      </div>
    )
  }

  return (
    <div className="min-h-screen py-12">
      <div className="max-w-5xl mx-auto px-4 animate-fade-slide-in">
        {/* Breadcrumb */}
        {challenge && (
          <div className="mb-6 flex items-center gap-2 text-sm text-foreground/70">
            <Link href="/challenges" className="hover:text-foreground">
              Challenges
            </Link>
            <span>/</span>
            <Link href={`/challenges/${challengeId}`} className="hover:text-foreground">
              {challenge.title}
            </Link>
            <span>/</span>
            <span className="text-foreground">Solution</span>
          </div>
        )}

        <div className="grid lg:grid-cols-3 gap-6">
          {/* Main Content */}
          <div className="lg:col-span-2 space-y-6">
            {/* Header */}
            <div className="tile-purple p-6 rounded-xl depth-card">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <h1 className="text-3xl font-bold bg-gradient-to-r from-purple-400 to-pink-400 bg-clip-text text-transparent mb-2">
                    {solution.title}
                  </h1>
                  <p className="text-foreground/70">{solution.description}</p>
                </div>
                {user && solution.userId === user.uid && (
                  <Button onClick={handleDelete} disabled={deleting} variant="destructive">
                    {deleting ? "Deleting..." : "Delete"}
                  </Button>
                )}
              </div>
            </div>

            {/* Creator */}
            {creator && (
              <Link href={`/profile/${solution.userId}`}>
                <div className="tile-cyan p-4 rounded-xl depth-card cursor-pointer">
                  <div className="flex items-center gap-3">
                    {creator.photoURL && (
                      <img
                        src={creator.photoURL || "/placeholder.svg"}
                        alt={creator.displayName}
                        className="w-12 h-12 rounded-full"
                      />
                    )}
                    <div>
                      <p className="font-medium">{creator.displayName}</p>
                      <p className="text-xs text-foreground/70">Trust Score: {creator.trustScore}</p>
                    </div>
                  </div>
                </div>
              </Link>
            )}

            {/* Code Section */}
            {solution.code && (
              <div className="tile-green p-6 rounded-xl depth-card">
                <div className="flex items-center justify-between mb-4">
                  <h2 className="text-xl font-bold text-green-300">Code</h2>
                  <span className="px-3 py-1 bg-white/10 rounded-full text-sm">{solution.codeLanguage || "code"}</span>
                </div>
                <pre className="bg-gray-900/80 p-4 rounded-lg overflow-x-auto">
                  <code className="text-sm font-mono">{solution.code}</code>
                </pre>
              </div>
            )}

            {/* Files Section */}
            {solution.files && solution.files.length > 0 && (
              <div className="tile-orange p-6 rounded-xl depth-card">
                <h2 className="text-xl font-bold text-orange-300 mb-4">Attachments ({solution.files.length})</h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {solution.files.map((file, index) => (
                    <a
                      key={index}
                      href={file.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-3 bg-white/5 p-4 rounded-lg border border-white/10 hover:border-orange-400 transition-colors"
                    >
                      <span className="text-2xl">
                        {file.type.startsWith("image/")
                          ? "🖼️"
                          : file.type.includes("pdf")
                            ? "📄"
                            : file.type.includes("presentation")
                              ? "📊"
                              : "📎"}
                      </span>
                      <div className="flex-1 min-w-0">
                        <p className="font-medium text-sm truncate">{file.name}</p>
                        <p className="text-xs text-foreground/50">{(file.size / 1024).toFixed(1)} KB</p>
                      </div>
                    </a>
                  ))}
                </div>
              </div>
            )}

            {/* Comments */}
            <div className="tile-pink p-6 rounded-xl depth-card">
              <h2 className="text-xl font-bold text-pink-300 mb-4">Comments ({comments.length})</h2>

              {user && (
                <div className="mb-6">
                  <textarea
                    value={newComment}
                    onChange={(e) => setNewComment(e.target.value)}
                    placeholder="Add a comment..."
                    className="w-full p-3 border border-white/20 rounded-lg bg-white/10 text-foreground mb-2 resize-y"
                    rows={3}
                  />
                  <Button
                    onClick={handleAddComment}
                    disabled={!newComment.trim() || submittingComment}
                    className="bg-gradient-to-r from-pink-600 to-purple-600"
                  >
                    {submittingComment ? "Posting..." : "Post Comment"}
                  </Button>
                </div>
              )}

              <div className="space-y-3">
                {comments.length === 0 ? (
                  <p className="text-foreground/70">No comments yet.</p>
                ) : (
                  comments.map((comment) => (
                    <div key={comment.id} className="bg-white/5 p-4 rounded-lg border border-white/10">
                      <p className="mb-2">{comment.content}</p>
                      <p className="text-xs text-foreground/50">
                        {new Date(comment.createdAt?.seconds * 1000 || comment.createdAt).toLocaleDateString()}
                      </p>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>

          {/* Sidebar */}
          <div className="space-y-4">
            {/* Rating */}
            <div className="tile-cyan p-6 rounded-xl depth-card sticky top-24">
              <h3 className="font-bold mb-4 text-cyan-300">Solution Rating</h3>
              <div className="text-4xl font-bold text-cyan-400 mb-2">{solution.rating?.toFixed(1) || "0.0"}/5</div>
              <p className="text-sm text-foreground/70 mb-6">{solution.totalRatings || 0} ratings</p>

              {user && solution.userId !== user.uid && (
                <div>
                  <p className="text-sm font-medium mb-3">Your Rating:</p>
                  <div className="flex gap-2 mb-3">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        key={star}
                        onClick={() => handleRating(star)}
                        disabled={submittingRating}
                        className={`text-2xl transition-all ${
                          userRating && userRating >= star
                            ? "text-yellow-400 scale-110"
                            : "text-gray-600 hover:text-gray-400"
                        }`}
                      >
                        ★
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Engagement */}
            <div className="tile-purple p-6 rounded-xl depth-card">
              <h3 className="font-bold mb-4 text-purple-300">Engagement</h3>
              <div className="space-y-3">
                <div className="flex justify-between items-center">
                  <span className="text-foreground/70">Likes</span>
                  <span className="font-bold">{solution.likes}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-foreground/70">Comments</span>
                  <span className="font-bold">{solution.commentCount}</span>
                </div>
              </div>
              <Button
                onClick={handleLike}
                variant={liked ? "default" : "outline"}
                className={`w-full mt-4 ${liked ? "bg-gradient-to-r from-pink-600 to-red-600" : "border-white/20"}`}
              >
                {liked ? "❤️ Liked" : "🤍 Like"}
              </Button>
            </div>

            {/* Back to Challenge */}
            <Link href={`/challenges/${challengeId}`}>
              <Button variant="outline" className="w-full border-white/20 bg-transparent">
                Back to Challenge
              </Button>
            </Link>
          </div>
        </div>
      </div>
    </div>
  )
}
