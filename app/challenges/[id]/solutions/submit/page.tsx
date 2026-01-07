"use client"

import type React from "react"

import { useState, useEffect, useRef } from "react"
import { useAuth } from "@/lib/auth-context"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { createSolution, getProject, getSolutionsByUserAndChallenge } from "@/lib/social-service"
import { ref, uploadBytes, getDownloadURL } from "firebase/storage"
import { storage } from "@/lib/firebase"
import type { Project, SolutionFile } from "@/lib/types"

const CODE_LANGUAGES = [
  { value: "javascript", label: "JavaScript" },
  { value: "typescript", label: "TypeScript" },
  { value: "python", label: "Python" },
  { value: "java", label: "Java" },
  { value: "cpp", label: "C++" },
  { value: "c", label: "C" },
  { value: "csharp", label: "C#" },
  { value: "go", label: "Go" },
  { value: "rust", label: "Rust" },
  { value: "ruby", label: "Ruby" },
  { value: "php", label: "PHP" },
  { value: "swift", label: "Swift" },
  { value: "kotlin", label: "Kotlin" },
  { value: "html", label: "HTML" },
  { value: "css", label: "CSS" },
  { value: "sql", label: "SQL" },
]

export default function SubmitSolutionPage({ params }: { params: Promise<{ id: string }> }) {
  const { user, loading: authLoading } = useAuth()
  const router = useRouter()
  const fileInputRef = useRef<HTMLInputElement>(null)

  const [challengeId, setChallengeId] = useState<string | null>(null)
  const [challenge, setChallenge] = useState<Project | null>(null)
  const [title, setTitle] = useState("")
  const [description, setDescription] = useState("")
  const [code, setCode] = useState("")
  const [codeLanguage, setCodeLanguage] = useState("javascript")
  const [files, setFiles] = useState<File[]>([])
  const [uploading, setUploading] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [loading, setLoading] = useState(true)
  const [userSolutionCount, setUserSolutionCount] = useState(0)

  useEffect(() => {
    const init = async () => {
      const resolvedParams = await params
      setChallengeId(resolvedParams.id)

      const challengeData = await getProject(resolvedParams.id)
      if (challengeData) {
        setChallenge(challengeData)
      }

      if (user) {
        const existingSolutions = await getSolutionsByUserAndChallenge(user.uid, resolvedParams.id)
        setUserSolutionCount(existingSolutions.length)
      }

      setLoading(false)
    }
    init()
  }, [params, user])

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      const newFiles = Array.from(e.target.files)
      setFiles((prev) => [...prev, ...newFiles])
    }
  }

  const removeFile = (index: number) => {
    setFiles((prev) => prev.filter((_, i) => i !== index))
  }

  const uploadFiles = async (): Promise<SolutionFile[]> => {
    const uploadedFiles: SolutionFile[] = []

    for (const file of files) {
      const fileRef = ref(storage, `solutions/${challengeId}/${Date.now()}_${file.name}`)
      await uploadBytes(fileRef, file)
      const url = await getDownloadURL(fileRef)

      uploadedFiles.push({
        name: file.name,
        url,
        type: file.type,
        size: file.size,
      })
    }

    return uploadedFiles
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!user || !challengeId) return
    if (!title.trim() || !description.trim()) {
      alert("Please fill in title and description")
      return
    }

    setSubmitting(true)
    try {
      let uploadedFiles: SolutionFile[] = []

      if (files.length > 0) {
        setUploading(true)
        uploadedFiles = await uploadFiles()
        setUploading(false)
      }

      const solutionId = await createSolution(
        challengeId,
        user.uid,
        title,
        description,
        code,
        codeLanguage,
        uploadedFiles,
      )

      router.push(`/challenges/${challengeId}/solutions/${solutionId}`)
    } catch (error) {
      console.error("Error submitting solution:", error)
      alert("Failed to submit solution. Please try again.")
    } finally {
      setSubmitting(false)
      setUploading(false)
    }
  }

  useEffect(() => {
    if (!authLoading && !user) {
      router.push("/auth/login")
    }
  }, [user, authLoading, router])

  if (loading || authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-pulse text-xl">Loading...</div>
      </div>
    )
  }

  if (!challenge) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="tile-pink p-8 rounded-xl text-center">
          <p className="text-red-400 mb-4">Challenge not found</p>
          <Button onClick={() => router.push("/challenges")}>Back to Challenges</Button>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen py-12">
      <div className="max-w-4xl mx-auto px-4 animate-fade-slide-in">
        {/* Header */}
        <div className="tile-purple p-6 rounded-xl depth-card mb-6">
          <h1 className="text-3xl font-bold bg-gradient-to-r from-purple-400 to-pink-400 bg-clip-text text-transparent mb-2">
            Submit Solution
          </h1>
          <p className="text-foreground/70">
            For challenge: <span className="text-purple-400 font-medium">{challenge.title}</span>
          </p>
          {userSolutionCount > 0 && (
            <div className="mt-3 p-3 bg-green-500/10 rounded-lg border border-green-500/30">
              <p className="text-sm text-green-300">
                💡 You have already submitted {userSolutionCount} solution{userSolutionCount > 1 ? "s" : ""} for this
                challenge. Feel free to submit another one with a different approach!
              </p>
            </div>
          )}
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Basic Info */}
          <div className="tile-cyan p-6 rounded-xl depth-card">
            <h2 className="text-xl font-bold text-cyan-300 mb-4">Basic Information</h2>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-2">Solution Title *</label>
                <Input
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Give your solution a descriptive title"
                  className="bg-white/10 border-white/20"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-2">Description *</label>
                <Textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Explain your approach, methodology, and key insights..."
                  className="bg-white/10 border border-white/20 min-h-[120px]"
                  required
                />
              </div>
            </div>
          </div>

          {/* Code Section */}
          <div className="tile-green p-6 rounded-xl depth-card">
            <h2 className="text-xl font-bold text-green-300 mb-4">Code (Optional)</h2>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-2">Programming Language</label>
                <select
                  value={codeLanguage}
                  onChange={(e) => setCodeLanguage(e.target.value)}
                  className="w-full px-4 py-2 bg-white/10 border border-white/20 rounded-lg"
                >
                  {CODE_LANGUAGES.map((lang) => (
                    <option key={lang.value} value={lang.value} className="bg-gray-900">
                      {lang.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium mb-2">Code</label>
                <textarea
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                  placeholder="Paste your code here..."
                  className="w-full p-4 bg-gray-900/80 border border-white/20 rounded-lg font-mono text-sm min-h-[300px] resize-y"
                  spellCheck={false}
                />
              </div>
            </div>
          </div>

          {/* File Upload Section */}
          <div className="tile-orange p-6 rounded-xl depth-card">
            <h2 className="text-xl font-bold text-orange-300 mb-4">Attachments (Optional)</h2>
            <p className="text-sm text-foreground/70 mb-4">
              Upload any files related to your solution (images, documents, code files, etc.)
            </p>

            <div
              onClick={() => fileInputRef.current?.click()}
              className="border-2 border-dashed border-white/30 rounded-xl p-8 text-center cursor-pointer hover:border-orange-400 transition-colors"
            >
              <div className="text-4xl mb-2">📁</div>
              <p className="font-medium">Click to upload or drag and drop</p>
              <p className="text-sm text-foreground/50 mt-1">
                Supports all file types: images, PDFs, PPTX, code files, etc.
              </p>
            </div>

            <input ref={fileInputRef} type="file" multiple onChange={handleFileChange} className="hidden" />

            {files.length > 0 && (
              <div className="mt-4 space-y-2">
                <h3 className="font-medium text-sm">Selected Files ({files.length})</h3>
                {files.map((file, index) => (
                  <div
                    key={index}
                    className="flex items-center justify-between bg-white/5 p-3 rounded-lg border border-white/10"
                  >
                    <div className="flex items-center gap-3">
                      <span className="text-2xl">
                        {file.type.startsWith("image/")
                          ? "🖼️"
                          : file.type.includes("pdf")
                            ? "📄"
                            : file.type.includes("presentation") || file.name.endsWith(".pptx")
                              ? "📊"
                              : file.name.endsWith(".py") || file.name.endsWith(".js") || file.name.endsWith(".ts")
                                ? "💻"
                                : "📎"}
                      </span>
                      <div>
                        <p className="font-medium text-sm">{file.name}</p>
                        <p className="text-xs text-foreground/50">{(file.size / 1024).toFixed(1)} KB</p>
                      </div>
                    </div>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => removeFile(index)}
                      className="text-red-400 hover:text-red-300"
                    >
                      Remove
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Submit Button */}
          <div className="flex gap-4">
            <Button type="button" variant="outline" onClick={() => router.back()} className="flex-1 border-white/20">
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={submitting || uploading || !title.trim() || !description.trim()}
              className="flex-1 bg-gradient-to-r from-purple-600 to-pink-600"
            >
              {uploading ? "Uploading Files..." : submitting ? "Submitting..." : "Submit Solution"}
            </Button>
          </div>
        </form>
      </div>
    </div>
  )
}
