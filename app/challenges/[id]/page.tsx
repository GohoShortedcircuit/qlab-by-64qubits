"use client"

import { useAuth } from "@/lib/auth-context"
import { getDoc, doc } from "firebase/firestore"
import { db } from "@/lib/firebase"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import Link from "next/link"
import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import type { Project, UserProfile, Solution } from "@/lib/types"
import {
  getProject,
  getProjectComments,
  isProjectLikedByUser,
  toggleProjectLike,
  addComment,
  deleteProject,
  rateProject,
  getUserProjectRating,
  getSolutionsByChallenge,
  toggleSolutionLike,
  isSolutionLikedByUser,
  getSolutionsByUserAndChallenge, // Import new function
} from "@/lib/social-service"

export default function ChallengeDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { user } = useAuth()
  const router = useRouter()
  const [projectId, setProjectId] = useState<string | null>(null)
  const [project, setProject] = useState<Project | null>(null)
  const [creator, setCreator] = useState<UserProfile | null>(null)
  const [liked, setLiked] = useState(false)
  const [comments, setComments] = useState<any[]>([])
  const [newComment, setNewComment] = useState("")
  const [loading, setLoading] = useState(true)
  const [submittingComment, setSubmittingComment] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [deleting, setDeleting] = useState(false)
  const [userRating, setUserRating] = useState<number | null>(null)
  const [submittingRating, setSubmittingRating] = useState(false)
  const [solutions, setSolutions] = useState<Solution[]>([])
  const [solutionCreators, setSolutionCreators] = useState<Record<string, UserProfile>>({})
  const [solutionLikes, setSolutionLikes] = useState<Record<string, boolean>>({})
  const [sortSolutions, setSortSolutions] = useState<"recent" | "rating" | "likes">("recent")
  const [userSolutions, setUserSolutions] = useState<Solution[]>([]) // Track user's own solutions

  useEffect(() => {
    const initParams = async () => {
      const resolvedParams = await params
      const id = resolvedParams.id

      if (id === "new" || id === "create") {
        router.replace("/challenges/create")
        return
      }

      setProjectId(id)
    }
    initParams()
  }, [params, router])

  useEffect(() => {
    if (!projectId) return

    const loadProject = async () => {
      try {
        const projectData = await getProject(projectId)

        if (projectData) {
          setProject(projectData)

          const creatorDoc = await getDoc(doc(db, "users", projectData.userId))
          if (creatorDoc.exists()) {
            setCreator(creatorDoc.data() as UserProfile)
          }

          if (user) {
            const isLiked = await isProjectLikedByUser(user.uid, projectId)
            setLiked(isLiked)

            const existingRating = await getUserProjectRating(user.uid, projectId)
            setUserRating(existingRating)

            const userOwnSolutions = await getSolutionsByUserAndChallenge(user.uid, projectId)
            setUserSolutions(userOwnSolutions)
          }

          const projectComments = await getProjectComments(projectId)
          setComments(projectComments)

          const challengeSolutions = await getSolutionsByChallenge(projectId)
          setSolutions(challengeSolutions)

          const creatorsMap: Record<string, UserProfile> = {}
          const likesMap: Record<string, boolean> = {}
          for (const solution of challengeSolutions) {
            if (!creatorsMap[solution.userId]) {
              const userDoc = await getDoc(doc(db, "users", solution.userId))
              if (userDoc.exists()) {
                creatorsMap[solution.userId] = userDoc.data() as UserProfile
              }
            }
            if (user) {
              likesMap[solution.id] = await isSolutionLikedByUser(user.uid, solution.id)
            }
          }
          setSolutionCreators(creatorsMap)
          setSolutionLikes(likesMap)
        } else {
          setError("Challenge not found")
        }
      } catch (error: any) {
        console.error("Error loading challenge:", error.message)
        setError("Failed to load challenge")
      } finally {
        setLoading(false)
      }
    }

    loadProject()
  }, [projectId, user])

  const handleLike = async () => {
    if (!user) return
    try {
      const newLikedState = await toggleProjectLike(user.uid, projectId!)
      setLiked(newLikedState)
      const updatedProject = await getProject(projectId!)
      if (updatedProject) setProject(updatedProject)
    } catch (error) {
      console.error("Error toggling like:", error)
    }
  }

  const handleRating = async (rating: number) => {
    if (!user || !projectId) return

    setSubmittingRating(true)
    try {
      await rateProject(user.uid, projectId, rating)
      setUserRating(rating)
      const updatedProject = await getProject(projectId)
      if (updatedProject) setProject(updatedProject)
    } catch (error) {
      console.error("Error rating challenge:", error)
    } finally {
      setSubmittingRating(false)
    }
  }

  const handleAddComment = async () => {
    if (!user || !newComment.trim()) return

    setSubmittingComment(true)
    try {
      await addComment(projectId!, user.uid, newComment)
      setNewComment("")
      const projectComments = await getProjectComments(projectId!)
      setComments(projectComments)
    } catch (error) {
      console.error("Error adding comment:", error)
    } finally {
      setSubmittingComment(false)
    }
  }

  const handleDelete = async () => {
    if (!user || !project || project.userId !== user.uid) {
      alert("You can only delete your own challenges")
      return
    }

    if (!confirm("Are you sure you want to delete this challenge? This action cannot be undone.")) {
      return
    }

    setDeleting(true)
    try {
      await deleteProject(projectId!)
      router.push("/challenges")
    } catch (error) {
      console.error("Error deleting challenge:", error)
      alert("Failed to delete challenge")
      setDeleting(false)
    }
  }

  const handleSolutionLike = async (solutionId: string) => {
    if (!user) return
    try {
      const newLikedState = await toggleSolutionLike(user.uid, solutionId)
      setSolutionLikes((prev) => ({ ...prev, [solutionId]: newLikedState }))
      const updatedSolutions = await getSolutionsByChallenge(projectId!)
      setSolutions(updatedSolutions)
    } catch (error) {
      console.error("Error toggling solution like:", error)
    }
  }

  const sortedSolutions = [...solutions].sort((a, b) => {
    if (sortSolutions === "rating") return (b.rating || 0) - (a.rating || 0)
    if (sortSolutions === "likes") return b.likes - a.likes
    return (
      new Date(b.createdAt?.seconds * 1000 || b.createdAt).getTime() -
      new Date(a.createdAt?.seconds * 1000 || a.createdAt).getTime()
    )
  })

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-pulse text-xl">Loading challenge...</div>
      </div>
    )
  }

  if (error || !project) {
    return (
      <div className="min-h-screen flex items-center justify-center px-4 animate-fade-slide-in">
        <Card className="tile-pink p-6 md:p-8 text-center depth-card">
          <p className="text-red-400 mb-4">{error || "Challenge not found"}</p>
          <Link href="/challenges">
            <Button className="bg-gradient-to-r from-purple-600 to-pink-600">Back to Challenges</Button>
          </Link>
        </Card>
      </div>
    )
  }

  return (
    <div className="min-h-screen">
      <div className="max-w-6xl mx-auto px-4 py-6 md:py-12 animate-fade-slide-in">
        <div className="grid lg:grid-cols-3 gap-4 md:gap-6">
          {/* Sidebar Stats - Shows first on mobile */}
          <div className="lg:col-span-1 lg:order-2 space-y-4">
            {/* Rating Tile */}
            <div className="tile-cyan p-4 md:p-6 rounded-xl depth-card">
              <h3 className="font-bold mb-3 md:mb-4 text-cyan-300 text-sm md:text-base">Challenge Rating</h3>
              <div className="text-3xl md:text-4xl font-bold text-cyan-400 mb-1 md:mb-2">
                {project.rating?.toFixed(1) || "0.0"}/5
              </div>
              <p className="text-xs md:text-sm text-foreground/70 mb-4 md:mb-6">{project.totalRatings || 0} ratings</p>

              {user && project.userId !== user.uid && (
                <div>
                  <p className="text-xs md:text-sm font-medium mb-2 md:mb-3">Your Rating:</p>
                  <div className="flex gap-1 md:gap-2 mb-2 md:mb-3">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        key={star}
                        onClick={() => handleRating(star)}
                        disabled={submittingRating}
                        className={`text-xl md:text-2xl transition-all duration-300 ${
                          userRating && userRating >= star
                            ? "text-yellow-400 scale-110"
                            : "text-gray-600 hover:text-gray-400 hover:scale-105"
                        }`}
                      >
                        ★
                      </button>
                    ))}
                  </div>
                  {userRating && <p className="text-xs text-foreground/50">Your rating: {userRating}/5</p>}
                </div>
              )}
            </div>

            {/* Stats Tile */}
            <div className="tile-purple p-4 md:p-6 rounded-xl depth-card">
              <h3 className="font-bold mb-3 md:mb-4 text-purple-300 text-sm md:text-base">Engagement</h3>
              <div className="space-y-2 md:space-y-3">
                <div className="flex justify-between items-center">
                  <span className="text-foreground/70 text-xs md:text-sm">Likes</span>
                  <button
                    onClick={handleLike}
                    disabled={!user}
                    className={`flex items-center gap-1 md:gap-2 px-2 md:px-3 py-1 rounded-full transition-all ${
                      liked ? "bg-pink-500/20 text-pink-400" : "bg-white/10 hover:bg-white/20"
                    }`}
                  >
                    <span>{liked ? "❤️" : "🤍"}</span>
                    <span className="text-sm md:text-base">{project.likes || 0}</span>
                  </button>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-foreground/70 text-xs md:text-sm">Comments</span>
                  <span className="px-2 md:px-3 py-1 bg-white/10 rounded-full text-sm md:text-base">
                    💬 {comments.length}
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-foreground/70 text-xs md:text-sm">Solutions</span>
                  <span className="px-2 md:px-3 py-1 bg-white/10 rounded-full text-sm md:text-base">
                    🚀 {solutions.length}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Main Content */}
          <div className="lg:col-span-2 lg:order-1 space-y-4 md:space-y-6">
            {/* Header Tile */}
            <div className="tile-purple p-4 md:p-6 rounded-xl depth-card">
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 md:gap-4 mb-3 md:mb-4">
                <div className="flex-1">
                  <h1 className="text-2xl sm:text-3xl md:text-4xl font-bold bg-gradient-to-r from-purple-400 to-pink-400 bg-clip-text text-transparent">
                    {project.title}
                  </h1>
                  <p className="text-foreground/70 mt-2 text-sm md:text-base">{project.description}</p>
                </div>
                {user && project.userId === user.uid && (
                  <Button
                    onClick={handleDelete}
                    disabled={deleting}
                    variant="destructive"
                    size="sm"
                    className="whitespace-nowrap self-start"
                  >
                    {deleting ? "Deleting..." : "Delete"}
                  </Button>
                )}
              </div>
            </div>

            {/* Creator Card */}
            {creator && (
              <Link href={`/profile/${project.userId}`}>
                <div className="tile-cyan p-3 md:p-4 rounded-xl depth-card cursor-pointer">
                  <div className="flex items-center gap-2 md:gap-3">
                    {creator.photoURL && (
                      <img
                        src={creator.photoURL || "/placeholder.svg"}
                        alt={creator.displayName}
                        className="w-10 h-10 md:w-12 md:h-12 rounded-full"
                      />
                    )}
                    <div>
                      <p className="font-medium text-sm md:text-base">{creator.displayName}</p>
                      <p className="text-xs text-foreground/70">Trust Score: {creator.trustScore}</p>
                    </div>
                  </div>
                </div>
              </Link>
            )}

            {/* Content Tile */}
            <div className="tile-pink p-4 md:p-6 rounded-xl depth-card">
              <div className="prose dark:prose-invert max-w-none whitespace-pre-wrap text-sm md:text-base">
                {project.content}
              </div>
            </div>

            {/* Tags Tile */}
            {project.tags && project.tags.length > 0 && (
              <div className="tile-green p-4 md:p-6 rounded-xl depth-card">
                <h3 className="font-bold mb-2 md:mb-3 text-green-300 text-sm md:text-base">Tags</h3>
                <div className="flex flex-wrap gap-2">
                  {project.tags.map((tag) => (
                    <span
                      key={tag}
                      className="px-2 md:px-3 py-1 bg-white/10 backdrop-blur-sm rounded-full text-xs md:text-sm border border-white/20"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* Solutions Section */}
            <div className="tile-orange p-4 md:p-6 rounded-xl depth-card">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4 md:mb-6">
                <h2 className="text-xl md:text-2xl font-bold text-orange-300">Solutions ({solutions.length})</h2>
                <div className="flex items-center gap-2 md:gap-3">
                  <select
                    value={sortSolutions}
                    onChange={(e) => setSortSolutions(e.target.value as any)}
                    className="px-2 md:px-3 py-1.5 md:py-2 bg-white/10 border border-white/20 rounded-lg text-xs md:text-sm"
                  >
                    <option value="recent">Recent</option>
                    <option value="rating">Top Rated</option>
                    <option value="likes">Most Liked</option>
                  </select>
                </div>
              </div>

              {user && (
                <div className="mb-6">
                  <Link href={`/challenges/${projectId}/solutions/submit`}>
                    <Button
                      size="lg"
                      className="w-full bg-gradient-to-r from-orange-500 via-pink-500 to-purple-500 hover:from-orange-600 hover:via-pink-600 hover:to-purple-600 text-white font-bold text-base md:text-lg py-3 md:py-4"
                    >
                      {userSolutions.length > 0
                        ? `Submit Another Solution (You have ${userSolutions.length} solution${userSolutions.length > 1 ? "s" : ""})`
                        : "Submit Your Solution"}
                    </Button>
                  </Link>
                </div>
              )}

              {!user && (
                <div className="mb-6 p-4 bg-white/5 rounded-lg border border-white/20 text-center">
                  <p className="text-foreground/70 mb-3">Sign in to submit your solution to this challenge</p>
                  <Link href="/auth/login">
                    <Button className="bg-gradient-to-r from-orange-500 to-pink-500">Sign In</Button>
                  </Link>
                </div>
              )}

              {user && userSolutions.length > 0 && (
                <div className="mb-6 p-4 bg-gradient-to-r from-green-500/10 to-cyan-500/10 rounded-lg border border-green-500/30">
                  <h3 className="font-bold text-green-300 mb-3 flex items-center gap-2">
                    <span>🎯</span>
                    Your Solutions ({userSolutions.length})
                  </h3>
                  <div className="space-y-2">
                    {userSolutions.map((solution) => (
                      <Link key={solution.id} href={`/challenges/${projectId}/solutions/${solution.id}`}>
                        <div className="bg-white/5 hover:bg-white/10 p-3 rounded-lg transition-all cursor-pointer border border-white/10">
                          <div className="flex justify-between items-start gap-3">
                            <div className="flex-1">
                              <p className="font-medium text-sm md:text-base">{solution.title}</p>
                              <p className="text-xs text-foreground/70 line-clamp-1">{solution.description}</p>
                            </div>
                            <div className="flex items-center gap-3 text-xs">
                              <span className="flex items-center gap-1">
                                <span className="text-yellow-400">★</span>
                                {solution.rating?.toFixed(1) || "0.0"}
                              </span>
                              <span className="flex items-center gap-1">❤️ {solution.likes}</span>
                            </div>
                          </div>
                        </div>
                      </Link>
                    ))}
                  </div>
                  <p className="text-xs text-foreground/50 mt-3">
                    💡 You can submit multiple solutions to showcase different approaches!
                  </p>
                </div>
              )}

              {sortedSolutions.length === 0 ? (
                <div className="text-center py-8 md:py-12 bg-white/5 rounded-lg border border-white/10">
                  <p className="text-foreground/70 mb-4 text-sm md:text-base">
                    No solutions yet. Be the first to submit!
                  </p>
                  {user && (
                    <Link href={`/challenges/${projectId}/solutions/submit`}>
                      <Button size="sm" className="bg-gradient-to-r from-orange-500 to-pink-500">
                        Submit Your Solution
                      </Button>
                    </Link>
                  )}
                </div>
              ) : (
                <div className="space-y-3 md:space-y-4">
                  {sortedSolutions.map((solution, index) => {
                    const solutionCreator = solutionCreators[solution.userId]
                    const isLiked = solutionLikes[solution.id]
                    const tileColors = ["tile-purple", "tile-cyan", "tile-pink", "tile-green"]
                    const tileColor = tileColors[index % tileColors.length]
                    const isUserSolution = user && solution.userId === user.uid // Check if it's user's solution

                    return (
                      <Link key={solution.id} href={`/challenges/${projectId}/solutions/${solution.id}`}>
                        <div
                          className={`${tileColor} p-4 md:p-5 rounded-xl depth-card cursor-pointer transition-all duration-300 hover:scale-[1.02] mb-3 md:mb-4 ${
                            isUserSolution ? "ring-2 ring-green-400/50" : ""
                          }`}
                        >
                          {isUserSolution && (
                            <div className="mb-2">
                              <span className="px-2 py-1 bg-green-500/20 text-green-300 text-xs rounded-full border border-green-500/30">
                                Your Solution
                              </span>
                            </div>
                          )}

                          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 md:gap-4">
                            <div className="flex-1">
                              <h3 className="font-bold text-base md:text-lg mb-1 md:mb-2">{solution.title}</h3>
                              <p className="text-foreground/70 text-xs md:text-sm line-clamp-2 mb-2 md:mb-3">
                                {solution.description}
                              </p>

                              {/* Solution Meta */}
                              <div className="flex flex-wrap items-center gap-2 md:gap-4 text-xs md:text-sm">
                                {solutionCreator && (
                                  <div className="flex items-center gap-1 md:gap-2">
                                    {solutionCreator.photoURL && (
                                      <img
                                        src={solutionCreator.photoURL || "/placeholder.svg"}
                                        alt={solutionCreator.displayName}
                                        className="w-5 h-5 md:w-6 md:h-6 rounded-full"
                                      />
                                    )}
                                    <span className="text-foreground/70">{solutionCreator.displayName}</span>
                                  </div>
                                )}
                                <span className="text-foreground/50">
                                  {new Date(
                                    solution.createdAt?.seconds * 1000 || solution.createdAt,
                                  ).toLocaleDateString()}
                                </span>
                              </div>
                            </div>

                            {/* Solution Stats */}
                            <div className="flex flex-row sm:flex-col items-center sm:items-end gap-2">
                              <div className="flex items-center gap-2 md:gap-3 text-xs md:text-sm">
                                <span className="flex items-center gap-1">
                                  <span className="text-yellow-400">★</span>
                                  {solution.rating?.toFixed(1) || "0.0"}
                                </span>
                                <span className="flex items-center gap-1">
                                  <span>{isLiked ? "❤️" : "🤍"}</span>
                                  {solution.likes}
                                </span>
                                <span className="flex items-center gap-1">
                                  <span>💬</span>
                                  {solution.commentCount}
                                </span>
                              </div>
                              <div className="flex gap-1">
                                {solution.code && (
                                  <span className="px-2 py-0.5 md:py-1 bg-white/10 rounded text-xs">
                                    {solution.codeLanguage || "code"}
                                  </span>
                                )}
                                {solution.files && solution.files.length > 0 && (
                                  <span className="px-2 py-0.5 md:py-1 bg-white/10 rounded text-xs">
                                    {solution.files.length} file(s)
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>
                        </div>
                      </Link>
                    )
                  })}
                </div>
              )}
            </div>

            {/* Comments Tile */}
            <div className="tile-cyan p-4 md:p-6 rounded-xl depth-card">
              <h2 className="text-xl md:text-2xl font-bold mb-4 md:mb-6 text-cyan-300">Discussion</h2>

              {user && (
                <div className="mb-4 md:mb-6">
                  <textarea
                    value={newComment}
                    onChange={(e) => setNewComment(e.target.value)}
                    placeholder="Add a comment..."
                    className="w-full p-2 md:p-3 border border-white/20 rounded-lg bg-white/10 backdrop-blur-sm text-foreground mb-2 resize-y text-sm md:text-base"
                    rows={3}
                  />
                  <Button
                    onClick={handleAddComment}
                    disabled={!newComment.trim() || submittingComment}
                    size="sm"
                    className="bg-gradient-to-r from-cyan-600 to-blue-600"
                  >
                    {submittingComment ? "Posting..." : "Post Comment"}
                  </Button>
                </div>
              )}

              <div className="space-y-3 md:space-y-4">
                {comments.length === 0 ? (
                  <p className="text-foreground/70 text-sm">No comments yet. Be the first to comment!</p>
                ) : (
                  comments.map((comment) => (
                    <div key={comment.id} className="bg-white/5 p-3 md:p-4 rounded-lg border border-white/10">
                      <p className="mb-2 text-sm md:text-base">{comment.content}</p>
                      <p className="text-xs text-foreground/50">
                        {new Date(comment.createdAt?.toDate?.() || comment.createdAt).toLocaleDateString()}
                      </p>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
