"use client"

import { useState, useEffect } from "react"
import { collection, getDocs, limit } from "firebase/firestore"
import { db } from "@/lib/firebase"
import { useAuth } from "@/lib/auth-context"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import type { Project, UserProfile } from "@/lib/types"

export default function HomePage() {
  const { user, loading: authLoading } = useAuth()
  const [allProjects, setAllProjects] = useState<Project[]>([])
  const [topUsers, setTopUsers] = useState<UserProfile[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const loadData = async () => {
      try {
        try {
          const projectsSnapshot = await getDocs(collection(db, "projects"), limit(100))
          const projects = projectsSnapshot.docs
            .map((doc) => ({
              ...(doc.data() as Project),
              id: doc.id,
            }))
            .filter((p) => p.published)
            .sort((a, b) => (b.likes || 0) - (a.likes || 0))

          setAllProjects(projects)
        } catch (error) {
          setAllProjects([])
        }

        try {
          const usersSnapshot = await getDocs(collection(db, "users"), limit(100))
          const users = usersSnapshot.docs
            .map((doc) => ({
              ...(doc.data() as UserProfile),
              uid: doc.id,
            }))
            .sort((a, b) => (b.trustScore || 0) - (a.trustScore || 0))
            .slice(0, 5)

          setTopUsers(users)
        } catch (error) {
          setTopUsers([])
        }
      } finally {
        setLoading(false)
      }
    }

    if (!authLoading) {
      loadData()
    }
  }, [authLoading])

  if (authLoading || loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-pulse text-xl">Loading...</div>
      </div>
    )
  }

  const trendingProjects = allProjects.slice(0, 3)
  const recentProjects = allProjects.slice(0, 6)

  return (
    <div className="min-h-screen">
      <section className="py-8 md:py-20 animate-fade-slide-in">
        <div className="max-w-6xl mx-auto px-4">
          <div className="grid md:grid-cols-2 gap-4 md:gap-8 items-stretch">
            {/* Left side - Hero content */}
            <div className="tile-purple rounded-xl md:rounded-2xl p-6 md:p-10 depth-card flex flex-col justify-center animate-slide-in-left stagger-1">
              <h1 className="text-3xl sm:text-4xl md:text-5xl lg:text-6xl font-bold mb-4 md:mb-6 leading-tight bg-gradient-to-r from-purple-400 via-pink-400 to-cyan-400 bg-clip-text text-transparent">
                Build Innovation with Trust
              </h1>
              <p className="text-base md:text-xl text-foreground/80 mb-6 md:mb-8 leading-relaxed">
                Join a community of creators and innovators. Share challenges, earn trust scores, and discover
                breakthrough ideas together.
              </p>
              <div className="flex flex-col sm:flex-row flex-wrap gap-3 md:gap-4">
                {!user && (
                  <>
                    <Link href="/auth/signup" className="w-full sm:w-auto">
                      <Button className="w-full sm:w-auto px-6 md:px-8 py-2.5 md:py-3 text-base md:text-lg bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 transition-all duration-300 hover:scale-105">
                        Get Started
                      </Button>
                    </Link>
                    <Link href="/challenges" className="w-full sm:w-auto">
                      <Button
                        variant="outline"
                        className="w-full sm:w-auto px-6 md:px-8 py-2.5 md:py-3 text-base md:text-lg backdrop-blur-sm border-purple-500/50 hover:bg-purple-500/10 bg-transparent transition-all duration-300 hover:scale-105"
                      >
                        Explore Challenges
                      </Button>
                    </Link>
                  </>
                )}
                {user && (
                  <Link href="/challenges/create" className="w-full sm:w-auto">
                    <Button className="w-full sm:w-auto px-6 md:px-8 py-2.5 md:py-3 text-base md:text-lg bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 transition-all duration-300 hover:scale-105">
                      Create Challenge
                    </Button>
                  </Link>
                )}
              </div>
            </div>

            {/* Right side - Logo showcase */}
            <div className="tile-cyan rounded-xl md:rounded-2xl p-6 md:p-10 depth-card flex flex-col items-center justify-center animate-slide-in-right stagger-2">
              <img
                src="/images/64qubits-logo.jpeg"
                alt="64qubits Team"
                className="w-48 md:w-72 h-auto mb-4 md:mb-6 rounded-lg shadow-2xl transition-transform duration-500 hover:scale-105"
              />
              <p className="text-xl md:text-2xl font-semibold text-cyan-300">Powered by 64qubits</p>
              <p className="text-foreground/60 mt-2 text-center text-sm md:text-base">Innovation meets collaboration</p>
            </div>
          </div>
        </div>
      </section>

      <section className="py-8 md:py-12 animate-fade-slide-up stagger-3">
        <div className="max-w-6xl mx-auto px-4">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 md:gap-4">
            <div className="tile-pink rounded-lg md:rounded-xl p-4 md:p-6 depth-card text-center">
              <div className="text-2xl md:text-4xl font-bold text-pink-300 mb-1 md:mb-2">{allProjects.length}</div>
              <div className="text-foreground/70 text-xs md:text-base">Challenges</div>
            </div>
            <div className="tile-cyan rounded-lg md:rounded-xl p-4 md:p-6 depth-card text-center">
              <div className="text-2xl md:text-4xl font-bold text-cyan-300 mb-1 md:mb-2">{topUsers.length}+</div>
              <div className="text-foreground/70 text-xs md:text-base">Innovators</div>
            </div>
            <div className="tile-green rounded-lg md:rounded-xl p-4 md:p-6 depth-card text-center">
              <div className="text-2xl md:text-4xl font-bold text-green-300 mb-1 md:mb-2">
                {allProjects.reduce((sum, p) => sum + (p.likes || 0), 0)}
              </div>
              <div className="text-foreground/70 text-xs md:text-base">Total Likes</div>
            </div>
            <div className="tile-orange rounded-lg md:rounded-xl p-4 md:p-6 depth-card text-center">
              <div className="text-2xl md:text-4xl font-bold text-orange-300 mb-1 md:mb-2">
                {allProjects.reduce((sum, p) => sum + (p.commentCount || 0), 0)}
              </div>
              <div className="text-foreground/70 text-xs md:text-base">Comments</div>
            </div>
          </div>
        </div>
      </section>

      {trendingProjects.length > 0 && (
        <section className="py-8 md:py-16 animate-fade-slide-up stagger-4">
          <div className="max-w-6xl mx-auto px-4">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 mb-6 md:mb-8">
              <h2 className="text-2xl md:text-4xl font-bold bg-gradient-to-r from-pink-400 to-orange-400 bg-clip-text text-transparent">
                Trending Challenges
              </h2>
              <Link href="/challenges">
                <Button
                  variant="outline"
                  size="sm"
                  className="backdrop-blur-sm border-pink-500/50 hover:bg-pink-500/10 bg-transparent transition-all duration-300 hover:scale-105"
                >
                  View All
                </Button>
              </Link>
            </div>
            <div className="grid sm:grid-cols-2 md:grid-cols-3 gap-4 md:gap-6">
              {trendingProjects.map((project, idx) => {
                const tileColors = ["tile-pink", "tile-orange", "tile-green"]
                return (
                  <Link key={project.id} href={`/challenges/${project.id}`}>
                    <Card
                      className={`${tileColors[idx % 3]} rounded-xl md:rounded-2xl p-4 md:p-6 depth-card cursor-pointer h-full`}
                    >
                      <h3 className="text-lg md:text-xl font-bold mb-2 line-clamp-1">{project.title}</h3>
                      <p className="text-foreground/70 mb-4 line-clamp-2 text-sm md:text-base">{project.description}</p>
                      <div className="flex gap-3 md:gap-4 text-xs md:text-sm text-foreground/60">
                        <span>❤️ {project.likes || 0}</span>
                        <span>💬 {project.commentCount || 0}</span>
                        <span>⭐ {(project.rating || 0).toFixed(1)}</span>
                      </div>
                    </Card>
                  </Link>
                )
              })}
            </div>
          </div>
        </section>
      )}

      {topUsers.length > 0 && (
        <section className="py-8 md:py-16 animate-fade-slide-up stagger-5">
          <div className="max-w-6xl mx-auto px-4">
            <h2 className="text-2xl md:text-4xl font-bold mb-6 md:mb-8 bg-gradient-to-r from-cyan-400 to-green-400 bg-clip-text text-transparent">
              Top Contributors
            </h2>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3 md:gap-4">
              {topUsers.map((userProfile, idx) => {
                const tileColors = ["tile-cyan", "tile-green", "tile-purple", "tile-pink", "tile-orange"]
                return (
                  <Link key={userProfile.uid} href={`/profile/${userProfile.uid}`}>
                    <Card
                      className={`${tileColors[idx % 5]} rounded-xl md:rounded-2xl p-4 md:p-6 depth-card cursor-pointer text-center`}
                    >
                      {userProfile.photoURL && (
                        <img
                          src={userProfile.photoURL || "/placeholder.svg"}
                          alt={userProfile.displayName}
                          className="w-12 h-12 md:w-16 md:h-16 rounded-full mx-auto mb-2 md:mb-3 border-2 border-white/20"
                        />
                      )}
                      <h3 className="font-bold mb-1 truncate text-sm md:text-base">{userProfile.displayName}</h3>
                      <p className="text-xs md:text-sm text-foreground/70 mb-1 md:mb-2">
                        ⭐ {userProfile.trustScore || 0}
                      </p>
                      <p className="text-xs text-foreground/60">👥 {userProfile.followers || 0}</p>
                    </Card>
                  </Link>
                )
              })}
            </div>
          </div>
        </section>
      )}

      {recentProjects.length > 0 && (
        <section className="py-8 md:py-16 animate-fade-slide-up stagger-6">
          <div className="max-w-6xl mx-auto px-4">
            <h2 className="text-2xl md:text-4xl font-bold mb-6 md:mb-8 bg-gradient-to-r from-green-400 to-cyan-400 bg-clip-text text-transparent">
              Recent Challenges
            </h2>
            <div className="grid sm:grid-cols-2 gap-4 md:gap-6">
              {recentProjects.map((project, idx) => {
                const tileColors = ["tile-purple", "tile-cyan", "tile-pink", "tile-green", "tile-orange"]
                return (
                  <Link key={project.id} href={`/challenges/${project.id}`}>
                    <Card
                      className={`${tileColors[idx % 5]} rounded-xl md:rounded-2xl p-4 md:p-6 depth-card cursor-pointer`}
                    >
                      <h3 className="text-xl md:text-2xl font-bold mb-2 line-clamp-1">{project.title}</h3>
                      <p className="text-foreground/70 mb-4 line-clamp-2 text-sm md:text-base">{project.description}</p>
                      <div className="flex flex-wrap gap-2 mb-4">
                        {(project.tags || []).slice(0, 3).map((tag) => (
                          <span
                            key={tag}
                            className="px-2 md:px-3 py-1 bg-white/10 backdrop-blur-sm rounded-full text-xs md:text-sm border border-white/20"
                          >
                            {tag}
                          </span>
                        ))}
                      </div>
                      <div className="flex gap-4 md:gap-6 text-xs md:text-sm text-foreground/60">
                        <span>❤️ {project.likes || 0}</span>
                        <span>💬 {project.commentCount || 0}</span>
                        <span>⭐ {(project.rating || 0).toFixed(1)}</span>
                      </div>
                    </Card>
                  </Link>
                )
              })}
            </div>
          </div>
        </section>
      )}

      {/* Empty State */}
      {allProjects.length === 0 && (
        <section className="py-8 md:py-16 animate-fade-slide-up stagger-3">
          <div className="max-w-6xl mx-auto px-4">
            <div className="tile-purple rounded-xl md:rounded-2xl p-8 md:p-12 depth-card text-center">
              <h3 className="text-2xl md:text-3xl font-bold mb-4 bg-gradient-to-r from-purple-400 to-pink-400 bg-clip-text text-transparent">
                Getting Started
              </h3>
              <p className="text-foreground/70 mb-6 md:mb-8 text-base md:text-lg">
                No challenges yet. Be the first to share your innovation!
              </p>
              {user && (
                <Link href="/challenges/create">
                  <Button className="px-6 md:px-8 bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 transition-all duration-300 hover:scale-105">
                    Create First Challenge
                  </Button>
                </Link>
              )}
              {!user && (
                <Link href="/auth/signup">
                  <Button className="px-6 md:px-8 bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 transition-all duration-300 hover:scale-105">
                    Sign Up Now
                  </Button>
                </Link>
              )}
            </div>
          </div>
        </section>
      )}
    </div>
  )
}
