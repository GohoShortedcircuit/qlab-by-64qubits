"use client"

import { useState, useEffect } from "react"
import { collection, getDocs, query, orderBy } from "firebase/firestore"
import { db } from "@/lib/firebase"
import { useAuth } from "@/lib/auth-context"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import Link from "next/link"
import { followUser, unfollowUser, isFollowing } from "@/lib/social-service"
import type { UserProfile } from "@/lib/types"

export default function ExplorePage() {
  const { user } = useAuth()
  const [users, setUsers] = useState<UserProfile[]>([])
  const [searchTerm, setSearchTerm] = useState("")
  const [sortBy, setSortBy] = useState("trustScore")
  const [loading, setLoading] = useState(true)
  const [followingMap, setFollowingMap] = useState<Record<string, boolean>>({})

  useEffect(() => {
    const loadUsers = async () => {
      try {
        const usersQuery = query(collection(db, "users"), orderBy(sortBy, "desc"))
        const snapshot = await getDocs(usersQuery)
        let userData = snapshot.docs.map((doc) => ({
          ...(doc.data() as UserProfile),
          uid: doc.id,
        }))

        // Filter by search term
        if (searchTerm) {
          userData = userData.filter(
            (u) =>
              u.displayName.toLowerCase().includes(searchTerm.toLowerCase()) ||
              u.githubUsername?.toLowerCase().includes(searchTerm.toLowerCase()),
          )
        }

        setUsers(userData)

        // Check following status
        if (user) {
          const followingStatus: Record<string, boolean> = {}
          for (const userProfile of userData) {
            if (userProfile.uid !== user.uid) {
              followingStatus[userProfile.uid] = await isFollowing(user.uid, userProfile.uid)
            }
          }
          setFollowingMap(followingStatus)
        }
      } catch (error) {
        console.error("Error loading users:", error)
      } finally {
        setLoading(false)
      }
    }

    const debounce = setTimeout(() => {
      loadUsers()
    }, 300)

    return () => clearTimeout(debounce)
  }, [searchTerm, sortBy, user])

  const handleFollowToggle = async (targetUserId: string) => {
    if (!user) return

    try {
      if (followingMap[targetUserId]) {
        await unfollowUser(user.uid, targetUserId)
      } else {
        await followUser(user.uid, targetUserId)
      }
      setFollowingMap((prev) => ({
        ...prev,
        [targetUserId]: !prev[targetUserId],
      }))
    } catch (error) {
      console.error("Error toggling follow:", error)
    }
  }

  if (loading) {
    return <div className="min-h-screen flex items-center justify-center">Loading...</div>
  }

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-6xl mx-auto px-4 py-12">
        <h1 className="text-4xl font-bold mb-8">Explore Community</h1>

        <div className="grid md:grid-cols-3 gap-4 mb-8">
          <Input
            placeholder="Search by name or GitHub username..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="md:col-span-2"
          />
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            className="px-4 py-2 border border-border rounded-lg bg-transparent text-foreground"
          >
            <option value="trustScore">Top Trust Score</option>
            <option value="followers">Most Followers</option>
            <option value="createdAt">Newest Members</option>
          </select>
        </div>

        {users.length === 0 ? (
          <Card className="p-12 text-center">
            <p className="text-muted">No users found</p>
          </Card>
        ) : (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {users.map((userProfile) => (
              <Card key={userProfile.uid} className="p-6">
                <div className="text-center mb-4">
                  {userProfile.photoURL && (
                    <img
                      src={userProfile.photoURL || "/placeholder.svg"}
                      alt={userProfile.displayName}
                      className="w-20 h-20 rounded-full mx-auto mb-3"
                    />
                  )}
                  <Link href={`/profile/${userProfile.uid}`}>
                    <h3 className="text-xl font-bold hover:text-primary">{userProfile.displayName}</h3>
                  </Link>
                  {userProfile.githubUsername && <p className="text-sm text-muted">@{userProfile.githubUsername}</p>}
                </div>

                <p className="text-sm text-muted text-center mb-4 line-clamp-2">{userProfile.bio}</p>

                <div className="grid grid-cols-3 gap-2 text-center mb-4 text-sm">
                  <div>
                    <p className="font-bold">{userProfile.trustScore}</p>
                    <p className="text-muted text-xs">Trust</p>
                  </div>
                  <div>
                    <p className="font-bold">{userProfile.followers}</p>
                    <p className="text-muted text-xs">Followers</p>
                  </div>
                  <div>
                    <p className="font-bold">{userProfile.totalRatings}</p>
                    <p className="text-muted text-xs">Ratings</p>
                  </div>
                </div>

                {user && user.uid !== userProfile.uid && (
                  <Button
                    onClick={() => handleFollowToggle(userProfile.uid)}
                    variant={followingMap[userProfile.uid] ? "default" : "outline"}
                    className={followingMap[userProfile.uid] ? "" : "bg-transparent"}
                    size="sm"
                  >
                    {followingMap[userProfile.uid] ? "Following" : "Follow"}
                  </Button>
                )}
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
