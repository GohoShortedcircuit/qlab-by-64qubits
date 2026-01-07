export interface UserProfile {
  uid: string
  email: string
  displayName: string
  photoURL?: string
  bio?: string
  githubUsername?: string
  githubId?: string
  trustScore: number
  averageRating: number
  totalRatings: number
  createdAt: Date
  updatedAt: Date
  followers: number
  following: number
}

export interface Project {
  id: string
  userId: string
  title: string
  description: string
  content: string
  tags: string[]
  likes: number
  rating: number
  totalRatings: number
  commentCount: number
  published: boolean
  createdAt: Date
  updatedAt: Date
}

export interface TrustScore {
  id: string
  raterId: string
  ratedUserId: string
  score: number // 1-5
  comment?: string
  createdAt: Date
}

export interface Comment {
  id: string
  projectId: string
  userId: string
  content: string
  likes: number
  createdAt: Date
  updatedAt: Date
}

export interface Follow {
  followerId: string
  followingId: string
  createdAt: Date
}

export interface Solution {
  id: string
  challengeId: string
  userId: string
  title: string
  description: string
  code?: string
  codeLanguage?: string
  files?: SolutionFile[]
  likes: number
  rating: number
  totalRatings: number
  commentCount: number
  createdAt: Date
  updatedAt: Date
}

export interface SolutionFile {
  name: string
  url: string
  type: string
  size: number
}

export interface SolutionComment {
  id: string
  solutionId: string
  userId: string
  content: string
  likes: number
  createdAt: Date
}
