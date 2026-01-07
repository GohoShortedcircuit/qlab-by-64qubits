"use client"

import type React from "react"
import { useState, useRef } from "react"
import { useAuth } from "@/lib/auth-context"
import { useRouter } from "next/navigation"
import { createProject } from "@/lib/social-service"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Card } from "@/components/ui/card"
import Link from "next/link"

interface UploadedFile {
  name: string
  size: number
  type: string
  url: string
}

const handleFileUpload = (files: FileList | null) => {
  if (!files) return
  const newFiles: UploadedFile[] = []
  Array.from(files).forEach((file) => {
    const url = URL.createObjectURL(file)
    newFiles.push({
      name: file.name,
      size: file.size,
      type: file.type,
      url,
    })
  })
  return newFiles
}

const handleDragOver = (e: React.DragEvent) => {
  e.preventDefault()
  return true
}

const handleDragLeave = () => {
  return false
}

const handleDrop = (e: React.DragEvent) => {
  e.preventDefault()
  return false
}

const removeFile = (index: number) => {
  return index
}

const formatFileSize = (bytes: number) => {
  if (bytes < 1024) return bytes + " B"
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + " KB"
  return (bytes / (1024 * 1024)).toFixed(1) + " MB"
}

const getFileIcon = (type: string) => {
  if (type.startsWith("image/")) return "🖼️"
  if (type.includes("pdf")) return "📄"
  if (type.includes("python") || type.includes("py")) return "🐍"
  if (type.includes("javascript") || type.includes("js")) return "⚡"
  if (type.includes("presentation") || type.includes("ppt")) return "📊"
  if (type.includes("document") || type.includes("doc")) return "📝"
  if (type.includes("zip") || type.includes("rar")) return "📦"
  return "📎"
}

export default function CreateChallengePage() {
  const { user, loading: authLoading } = useAuth()
  const router = useRouter()
  const fileInputRef = useRef<HTMLInputElement>(null)

  const [title, setTitle] = useState("")
  const [description, setDescription] = useState("")
  const [content, setContent] = useState("")
  const [code, setCode] = useState("")
  const [codeLanguage, setCodeLanguage] = useState("javascript")
  const [tags, setTags] = useState("")
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState("")
  const [uploadedFiles, setUploadedFiles] = useState<UploadedFile[]>([])
  const [isDragging, setIsDragging] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError("")

    try {
      const tagArray = tags
        .split(",")
        .map((tag) => tag.trim())
        .filter((tag) => tag)

      let fullContent = content
      if (code.trim()) {
        fullContent += `\n\n## Code (${codeLanguage})\n\`\`\`${codeLanguage}\n${code}\n\`\`\``
      }

      if (uploadedFiles.length > 0) {
        fullContent += "\n\n## Attached Files\n"
        uploadedFiles.forEach((file) => {
          fullContent += `- ${file.name} (${formatFileSize(file.size)})\n`
        })
      }

      const projectId = await createProject(user!.uid, title, description, fullContent, tagArray)
      router.push(`/challenges/${projectId}`)
    } catch (err: any) {
      setError(err.message || "Failed to create challenge")
    } finally {
      setLoading(false)
    }
  }

  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-xl text-foreground/70">Loading...</div>
      </div>
    )
  }

  if (!user) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Card className="tile-purple p-8 text-center max-w-md depth-card">
          <p className="mb-4 text-foreground/70">You need to sign in to create a challenge</p>
          <Link href="/auth/login">
            <Button className="bg-gradient-to-r from-purple-600 to-pink-600">Sign In</Button>
          </Link>
        </Card>
      </div>
    )
  }

  return (
    <div className="min-h-screen">
      <div className="max-w-4xl mx-auto px-4 py-12">
        <h1 className="text-5xl font-bold mb-8 bg-gradient-to-r from-purple-400 via-pink-400 to-cyan-400 bg-clip-text text-transparent">
          Create a New Challenge
        </h1>

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Basic Info Tile */}
          <div className="tile-purple rounded-2xl p-8 depth-card transition-all duration-200">
            <h2 className="text-2xl font-bold mb-6 text-purple-300">Basic Information</h2>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-2">Challenge Title</label>
                <Input
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Enter challenge title"
                  required
                  className="bg-white/10 backdrop-blur-sm border-white/20"
                />
              </div>

              <div>
                <label className="block text-sm font-medium mb-2">Description</label>
                <Textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Describe your challenge in a few sentences"
                  rows={3}
                  required
                  className="bg-white/10 backdrop-blur-sm border-white/20"
                />
              </div>

              <div>
                <label className="block text-sm font-medium mb-2">Tags (comma-separated)</label>
                <Input
                  value={tags}
                  onChange={(e) => setTags(e.target.value)}
                  placeholder="innovation, technology, web3, ai"
                  className="bg-white/10 backdrop-blur-sm border-white/20"
                />
              </div>
            </div>
          </div>

          {/* Content Tile */}
          <div className="tile-cyan rounded-2xl p-8 depth-card transition-all duration-200">
            <h2 className="text-2xl font-bold mb-6 text-cyan-300">Challenge Content</h2>
            <Textarea
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="Share detailed information about your challenge..."
              rows={8}
              required
              className="bg-white/10 backdrop-blur-sm border-white/20"
            />
          </div>

          {/* Code Editor Tile */}
          <div className="tile-pink rounded-2xl p-8 depth-card transition-all duration-200">
            <h2 className="text-2xl font-bold mb-6 text-pink-300">Code Section (Optional)</h2>
            <div className="mb-4">
              <label className="block text-sm font-medium mb-2">Programming Language</label>
              <select
                value={codeLanguage}
                onChange={(e) => setCodeLanguage(e.target.value)}
                className="px-4 py-2 rounded-lg bg-white/10 backdrop-blur-sm border border-white/20 text-foreground w-full md:w-auto"
              >
                <option value="javascript">JavaScript</option>
                <option value="typescript">TypeScript</option>
                <option value="python">Python</option>
                <option value="java">Java</option>
                <option value="cpp">C++</option>
                <option value="csharp">C#</option>
                <option value="go">Go</option>
                <option value="rust">Rust</option>
                <option value="html">HTML</option>
                <option value="css">CSS</option>
                <option value="sql">SQL</option>
                <option value="bash">Bash</option>
              </select>
            </div>
            <textarea
              value={code}
              onChange={(e) => setCode(e.target.value)}
              placeholder={`// Write your ${codeLanguage} code here...\n\nfunction example() {\n  console.log("Hello, Q Lab!");\n}`}
              rows={12}
              className="code-editor w-full p-4 text-sm text-green-300 resize-y"
              spellCheck={false}
            />
          </div>

          {/* File Upload Tile */}
          <div className="tile-green rounded-2xl p-8 depth-card transition-all duration-200">
            <h2 className="text-2xl font-bold mb-6 text-green-300">Attach Files (Optional)</h2>
            <p className="text-foreground/70 mb-4 text-sm">
              Upload any files related to your challenge: images, documents, presentations, code files, etc.
            </p>

            <div
              className={`file-upload-zone p-8 text-center cursor-pointer ${isDragging ? "drag-over" : ""}`}
              onDragOver={(e) => setIsDragging(handleDragOver(e))}
              onDragLeave={() => setIsDragging(handleDragLeave())}
              onDrop={(e) => {
                setIsDragging(handleDragLeave())
                setUploadedFiles((prev) => [...prev, ...handleFileUpload(e.dataTransfer.files)])
              }}
              onClick={() => fileInputRef.current?.click()}
            >
              <input
                ref={fileInputRef}
                type="file"
                multiple
                onChange={(e) => setUploadedFiles((prev) => [...prev, ...handleFileUpload(e.target.files)])}
                className="hidden"
                accept="*/*"
              />
              <div className="text-4xl mb-4">📁</div>
              <p className="text-foreground/70 mb-2">Drag and drop files here, or click to browse</p>
              <p className="text-foreground/50 text-sm">Supports: Images, PDFs, PPTX, Python, JavaScript, and more</p>
            </div>

            {uploadedFiles.length > 0 && (
              <div className="mt-6 space-y-3">
                <h3 className="font-medium text-sm text-foreground/70">Uploaded Files:</h3>
                {uploadedFiles.map((file, index) => (
                  <div
                    key={index}
                    className="flex items-center justify-between p-3 bg-white/5 rounded-lg border border-white/10"
                  >
                    <div className="flex items-center gap-3">
                      <span className="text-2xl">{getFileIcon(file.type)}</span>
                      <div>
                        <p className="font-medium text-sm">{file.name}</p>
                        <p className="text-xs text-foreground/50">{formatFileSize(file.size)}</p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setUploadedFiles((prev) => prev.filter((_, i) => i !== index))}
                      className="text-red-400 hover:text-red-300 transition-colors p-1"
                    >
                      ✕
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {error && <div className="tile-orange rounded-xl p-4 text-red-300">{error}</div>}

          <div className="flex gap-4">
            <Button
              type="submit"
              disabled={loading}
              className="px-8 bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 transition-all duration-200 hover:scale-105"
            >
              {loading ? "Creating..." : "Create Challenge"}
            </Button>
            <Link href="/challenges">
              <Button
                variant="outline"
                className="bg-transparent backdrop-blur-sm border-white/20 hover:bg-white/10 transition-all duration-200"
              >
                Cancel
              </Button>
            </Link>
          </div>
        </form>
      </div>
    </div>
  )
}
