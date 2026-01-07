"use client"

import { useEffect, useState } from "react"
import { doc, getDoc, collection, query, where, getDocs } from "firebase/firestore"
import { db } from "@/lib/firebase"
import { useAuth } from "@/lib/auth-context"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import Link from "next/link"
import type { UserProfile, TrustScore } from "@/lib/types"
import { followUser, unfollowUser, isFollowing, getFollowersDetails, getFollowingDetails } from "@/lib/social-service"
import ProfileProjects from "@/components/profile-projects"

export default function ProfilePage({ params }: { params: Promise<{ id: string }> }) {
  const { user } = useAuth()
  const [userId, setUserId] = useState<string | null>(null)
  const [profile, setProfile] = useState<UserProfile | null>(null)
  const [trustScores, setTrustScores] = useState<TrustScore[]>([])
  const [loading, setLoading] = useState(true)
  const [isUserFollowing, setIsUserFollowing] = useState(false)
  const [followers, setFollowers] = useState<UserProfile[]>([])
  const [following, setFollowing] = useState<UserProfile[]>([])
  const [rating, setRating] = useState(0)
  const [ratingComment, setRatingComment] = useState("")
  const [submittingRating, setSubmittingRating] = useState(false)

  useEffect(() => {
    const initParams = async () => {
      const resolvedParams = await params
      setUserId(resolvedParams.id)
    }
    initParams()
  }, [params])

  useEffect(() => {
    if (!userId) return

    const loadProfile = async () => {
      try {
        console.log("[v0] Loading profile for user:", userId)
        const docSnap = await getDoc(doc(db, "users", userId))
        if (docSnap.exists()) {
          setProfile(docSnap.data() as UserProfile)
          console.log("[v0] Profile loaded:", docSnap.data())

          const followersData = await getFollowersDetails(userId)
          const followingData = await getFollowingDetails(userId)
          setFollowers(followersData)
          setFollowing(followingData)
        } else {
          console.log("[v0] Profile not found for user:", userId)
        }

        // Load trust scores
        const scoresQuery = query(collection(db, "trustScores"), where("ratedUserId", "==", userId))
        const scoresSnap = await getDocs(scoresQuery)
        setTrustScores(scoresSnap.docs.map((doc) => ({ id: doc.id, ...doc.data() }) as TrustScore))

        // Check if current user is following
        if (user) {
          const following = await isFollowing(user.uid, userId)
          setIsUserFollowing(following)
        }
      } catch (error) {
        console.error("[v0] Error loading profile:", error)
      } finally {
        setLoading(false)
      }
    }

    loadProfile()
  }, [userId, user])

  const handleFollow = async () => {
    if (!user || !userId) return

    try {
      if (isUserFollowing) {
        await unfollowUser(user.uid, userId)
      } else {
        await followUser(user.uid, userId)
      }
      setIsUserFollowing(!isUserFollowing)
    } catch (error) {
      console.error("[v0] Error toggling follow:", error)
    }
  }

  const handleSubmitRating = async () => {
    if (!user || rating === 0 || !userId) return

    setSubmittingRating(true)
    try {
      console.log("[v0] Submitting rating:", rating, ratingComment)
      setRating(0)
      setRatingComment("")
    } catch (error) {
      console.error("[v0] Error submitting rating:", error)
    } finally {
      setSubmittingRating(false)
    }
  }

  if (loading) {
    return <div className="min-h-screen flex items-center justify-center">Loading profile...</div>
  }

  if (!profile) {
    return (
      <div className="min-h-screen flex items-center justify-center px-4">
        <Card className="p-6 md:p-8 text-center">
          <p className="text-red-500 mb-4">Profile not found</p>
          <Link href="/explore">
            <Button>Back to Explore</Button>
          </Link>
        </Card>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-6xl mx-auto px-4 py-6 md:py-12">
        <div className="grid md:grid-cols-3 gap-4 md:gap-6">
          {/* Left Sidebar - Profile Card */}
          <div className="space-y-4 md:space-y-6">
            {/* Profile Card */}
            <div className="tile-purple p-4 md:p-6 rounded-xl text-center">
              {profile.photoURL && (
                <img
                  src={profile.photoURL || "/placeholder.svg"}
                  alt="Profile"
                  className="w-20 h-20 md:w-24 md:h-24 rounded-full mx-auto mb-3 md:mb-4"
                />
              )}
              <h1 className="text-xl md:text-2xl font-bold mb-1 md:mb-2">{profile.displayName}</h1>
              {profile.githubUsername && <p className="text-muted text-sm mb-2 md:mb-4">@{profile.githubUsername}</p>}
              <p className="text-xs md:text-sm text-muted mb-4 md:mb-6 line-clamp-3">{profile.bio}</p>

              {user?.uid !== userId && (
                <Button
                  onClick={handleFollow}
                  variant={isUserFollowing ? "outline" : "default"}
                  className="w-full mb-3 md:mb-4"
                  size="sm"
                >
                  {isUserFollowing ? "Following" : "Follow"}
                </Button>
              )}

              {user?.uid === userId && (
                <Link href="/profile/settings" className="inline-block w-full">
                  <Button variant="outline" size="sm" className="w-full bg-transparent">
                    Edit Profile
                  </Button>
                </Link>
              )}
            </div>

            {/* Trust Score & Stats - side by side on mobile */}
            <div className="grid grid-cols-2 md:grid-cols-1 gap-3 md:gap-4">
              {/* Trust Score Card */}
              <div className="tile-cyan p-4 md:p-6 rounded-xl">
                <h3 className="font-bold mb-2 md:mb-4 text-sm md:text-base">Trust Score</h3>
                <div className="text-2xl md:text-4xl font-bold text-chart-2 mb-1 md:mb-2">
                  {profile.trustScore || 0}
                </div>
                <p className="text-xs md:text-sm text-muted mb-2 md:mb-4">{profile.totalRatings || 0} ratings</p>
                <div className="text-xs md:text-sm">
                  <p className="font-medium">Avg: {profile.averageRating?.toFixed(1) || "0.0"}/5</p>
                </div>
              </div>

              {/* Stats Grid */}
              <div className="tile-pink p-4 md:p-6 rounded-xl">
                <div className="grid grid-cols-2 gap-2 md:gap-4 text-center">
                  <div>
                    <p className="text-xl md:text-2xl font-bold text-chart-3">{profile.followers || 0}</p>
                    <p className="text-xs text-muted">Followers</p>
                  </div>
                  <div>
                    <p className="text-xl md:text-2xl font-bold text-chart-3">{profile.following || 0}</p>
                    <p className="text-xs text-muted">Following</p>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Main Content */}
          <div className="md:col-span-2 space-y-4 md:space-y-6">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 md:gap-6">
              {/* Followers Tile */}
              <div className="tile-green p-4 md:p-6 rounded-xl">
                <h3 className="font-bold mb-3 md:mb-4 text-sm md:text-base">Followers ({followers.length})</h3>
                <div className="space-y-2 md:space-y-3 max-h-48 md:max-h-64 overflow-y-auto">
                  {followers.length === 0 ? (
                    <p className="text-xs md:text-sm text-muted">No followers yet</p>
                  ) : (
                    followers.map((follower) => (
                      <Link key={follower.uid} href={`/profile/${follower.uid}`}>
                        <div className="flex items-center gap-2 p-2 hover:bg-background/50 rounded cursor-pointer transition">
                          {follower.photoURL && (
                            <img
                              src={follower.photoURL || "/placeholder.svg"}
                              alt={follower.displayName}
                              className="w-6 h-6 md:w-8 md:h-8 rounded-full"
                            />
                          )}
                          <span className="text-xs md:text-sm font-medium truncate">{follower.displayName}</span>
                        </div>
                      </Link>
                    ))
                  )}
                </div>
              </div>

              {/* Following Tile */}
              <div className="tile-orange p-4 md:p-6 rounded-xl">
                <h3 className="font-bold mb-3 md:mb-4 text-sm md:text-base">Following ({following.length})</h3>
                <div className="space-y-2 md:space-y-3 max-h-48 md:max-h-64 overflow-y-auto">
                  {following.length === 0 ? (
                    <p className="text-xs md:text-sm text-muted">Not following anyone yet</p>
                  ) : (
                    following.map((followingUser) => (
                      <Link key={followingUser.uid} href={`/profile/${followingUser.uid}`}>
                        <div className="flex items-center gap-2 p-2 hover:bg-background/50 rounded cursor-pointer transition">
                          {followingUser.photoURL && (
                            <img
                              src={followingUser.photoURL || "/placeholder.svg"}
                              alt={followingUser.displayName}
                              className="w-6 h-6 md:w-8 md:h-8 rounded-full"
                            />
                          )}
                          <span className="text-xs md:text-sm font-medium truncate">{followingUser.displayName}</span>
                        </div>
                      </Link>
                    ))
                  )}
                </div>
              </div>
            </div>

            {/* Rate User */}
            {user && user.uid !== userId && (
              <div className="tile-cyan p-4 md:p-6 rounded-xl">
                <h3 className="font-bold mb-3 md:mb-4 text-sm md:text-base">Rate This User</h3>
                <div className="space-y-3 md:space-y-4">
                  <div>
                    <label className="block text-xs md:text-sm font-medium mb-2">Rating (1-5)</label>
                    <div className="flex gap-1 md:gap-2">
                      {[1, 2, 3, 4, 5].map((star) => (
                        <button
                          key={star}
                          onClick={() => setRating(star)}
                          className={`text-xl md:text-2xl transition-all ${
                            rating >= star ? "text-chart-3 scale-110" : "text-gray-600 hover:text-gray-500"
                          }`}
                        >
                          ★
                        </button>
                      ))}
                    </div>
                  </div>
                  <div>
                    <textarea
                      placeholder="Add a comment (optional)"
                      value={ratingComment}
                      onChange={(e) => setRatingComment(e.target.value)}
                      className="w-full p-2 md:p-3 border border-border rounded-lg bg-background text-foreground text-sm"
                      rows={2}
                    />
                  </div>
                  <Button onClick={handleSubmitRating} disabled={rating === 0 || submittingRating} size="sm">
                    {submittingRating ? "Submitting..." : "Submit Rating"}
                  </Button>
                </div>
              </div>
            )}

            {/* Recent Ratings */}
            <div className="tile-purple p-4 md:p-6 rounded-xl">
              <h3 className="font-bold mb-3 md:mb-4 text-sm md:text-base">Recent Ratings</h3>
              {trustScores.length === 0 ? (
                <p className="text-muted text-xs md:text-sm">No ratings yet</p>
              ) : (
                <div className="space-y-3 md:space-y-4">
                  {trustScores.map((score) => (
                    <div key={score.id} className="pb-3 md:pb-4 border-b border-border last:border-b-0">
                      <div className="flex items-center justify-between mb-1 md:mb-2">
                        <span className="font-medium text-chart-3 text-sm md:text-base">{score.score}/5</span>
                        <span className="text-xs text-muted">
                          {new Date(score.createdAt?.toDate?.() || score.createdAt).toLocaleDateString()}
                        </span>
                      </div>
                      {score.comment && <p className="text-xs md:text-sm text-muted">{score.comment}</p>}
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Profile Projects */}
            {userId && <ProfileProjects userId={userId} />}
          </div>
        </div>
      </div>
    </div>
  )
}
