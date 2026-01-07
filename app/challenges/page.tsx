"use client"

import { useState, useEffect } from "react"
import { collection, getDocs, query, orderBy } from "firebase/firestore"
import { db } from "@/lib/firebase"
import { useAuth } from "@/lib/auth-context"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import type { Project } from "@/lib/types"

export default function ChallengesPage() {
  const { user } = useAuth()
  const [projects, setProjects] = useState<Project[]>([])
  const [loading, setLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState("")
  const [sortBy, setSortBy] = useState<"recent" | "popular" | "rating">("recent")
  const [selectedTags, setSelectedTags] = useState<string[]>([])

  useEffect(() => {
    const loadProjects = async () => {
      try {
        const projectsQuery = query(collection(db, "projects"), orderBy("createdAt", "desc"))
        const snapshot = await getDocs(projectsQuery)
        setProjects(
          snapshot.docs.map((doc) => ({
            ...(doc.data() as Project),
            id: doc.id,
          })),
        )
      } catch (error) {
        console.error("Error loading challenges:", error)
      } finally {
        setLoading(false)
      }
    }

    loadProjects()
  }, [])

  const allTags = Array.from(new Set(projects.flatMap((p) => p.tags || [])))

  const filteredProjects = projects
    .filter((project) => {
      const matchesSearch =
        project.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        project.description.toLowerCase().includes(searchQuery.toLowerCase())

      const matchesTags = selectedTags.length === 0 || selectedTags.some((tag) => (project.tags || []).includes(tag))

      return matchesSearch && matchesTags
    })
    .sort((a, b) => {
      if (sortBy === "popular") {
        return (b.likes || 0) - (a.likes || 0)
      } else if (sortBy === "rating") {
        return (b.rating || 0) - (a.rating || 0)
      }
      return 0
    })

  const toggleTag = (tag: string) => {
    setSelectedTags((prev) => (prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]))
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-pulse text-xl">Loading challenges...</div>
      </div>
    )
  }

  return (
    <div className="min-h-screen">
      <div className="max-w-6xl mx-auto px-4 py-12 animate-fade-slide-in">
        <div className="flex justify-between items-center mb-8">
          <h1 className="text-5xl font-bold bg-gradient-to-r from-purple-400 via-pink-400 to-cyan-400 bg-clip-text text-transparent">
            Discover Challenges
          </h1>
          {user && (
            <Link href="/challenges/new">
              <Button className="bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 transition-all duration-300 hover:scale-105">
                Create Challenge
              </Button>
            </Link>
          )}
        </div>

        {/* Filters */}
        <div className="tile-purple rounded-2xl p-6 depth-card mb-8 animate-fade-slide-up stagger-1">
          <div className="grid md:grid-cols-2 gap-4 mb-4">
            <Input
              type="text"
              placeholder="Search challenges..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="bg-white/10 backdrop-blur-sm border-white/20"
            />

            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as "recent" | "popular" | "rating")}
              className="px-4 py-2 rounded-lg bg-white/10 backdrop-blur-sm border border-white/20 text-foreground"
            >
              <option value="recent">Recent</option>
              <option value="popular">Most Popular</option>
              <option value="rating">Highest Rated</option>
            </select>
          </div>

          {allTags.length > 0 && (
            <div>
              <p className="text-sm text-foreground/70 mb-2">Filter by tags:</p>
              <div className="flex flex-wrap gap-2">
                {allTags.map((tag) => (
                  <button
                    key={tag}
                    onClick={() => toggleTag(tag)}
                    className={`px-3 py-1 rounded-full text-sm transition-all duration-300 ${
                      selectedTags.includes(tag)
                        ? "bg-gradient-to-r from-purple-600 to-pink-600 text-white"
                        : "bg-white/10 backdrop-blur-sm border border-white/20 hover:bg-white/20"
                    }`}
                  >
                    {tag}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="mb-6 animate-fade-slide-up stagger-2">
          <p className="text-foreground/70">
            Showing {filteredProjects.length} of {projects.length} challenges
          </p>
        </div>

        {filteredProjects.length === 0 ? (
          <Card className="tile-cyan rounded-2xl p-12 depth-card text-center animate-fade-slide-up stagger-3">
            <p className="text-lg mb-4">
              {projects.length === 0
                ? "No challenges yet. Be the first to share!"
                : "No challenges match your filters. Try adjusting your search."}
            </p>
            {user && projects.length === 0 && (
              <Link href="/challenges/new">
                <Button className="bg-gradient-to-r from-cyan-600 to-green-600 hover:from-cyan-700 hover:to-green-700 transition-all duration-300">
                  Create Challenge
                </Button>
              </Link>
            )}
          </Card>
        ) : (
          <div className="grid gap-6">
            {filteredProjects.map((project, idx) => {
              const tileColors = ["tile-purple", "tile-cyan", "tile-pink", "tile-green", "tile-orange"]
              return (
                <Link key={project.id} href={`/challenges/${project.id}`}>
                  <Card
                    className={`${tileColors[idx % 5]} rounded-2xl p-6 depth-card cursor-pointer animate-fade-slide-up`}
                    style={{ animationDelay: `${0.1 * (idx % 5)}s` }}
                  >
                    <h2 className="text-2xl font-bold mb-2">{project.title}</h2>
                    <p className="text-foreground/70 mb-4">{project.description}</p>
                    <div className="flex flex-wrap gap-2 mb-4">
                      {(project.tags || []).map((tag) => (
                        <span
                          key={tag}
                          className="px-3 py-1 bg-white/10 backdrop-blur-sm rounded-full text-sm border border-white/20"
                        >
                          {tag}
                        </span>
                      ))}
                    </div>
                    <div className="flex gap-6 text-sm text-foreground/60">
                      <span>❤️ {project.likes || 0}</span>
                      <span>💬 {project.commentCount || 0}</span>
                      <span>⭐ {(project.rating || 0).toFixed(1)}</span>
                    </div>
                  </Card>
                </Link>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}
