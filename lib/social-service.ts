import {
  collection,
  query,
  where,
  getDocs,
  doc,
  getDoc,
  updateDoc,
  writeBatch,
  Timestamp,
  addDoc,
} from "firebase/firestore"
import { db } from "./firebase"
import type { Project, Comment, UserProfile, Solution, SolutionFile } from "./types"

// Projects
export async function createProject(
  userId: string,
  title: string,
  description: string,
  content: string,
  tags: string[],
): Promise<string> {
  const projectsCollection = collection(db, "projects")
  const newProjectRef = await addDoc(projectsCollection, {
    userId,
    title,
    description,
    content,
    tags,
    likes: 0,
    rating: 0,
    totalRatings: 0,
    commentCount: 0,
    published: true,
    createdAt: Timestamp.now(),
    updatedAt: Timestamp.now(),
  })
  return newProjectRef.id
}

export async function getProjectsByUser(userId: string): Promise<Project[]> {
  const projectsQuery = query(collection(db, "projects"), where("userId", "==", userId))
  const snapshot = await getDocs(projectsQuery)
  return snapshot.docs.map((doc) => ({
    ...(doc.data() as Project),
    id: doc.id,
  }))
}

export async function getProject(projectId: string): Promise<Project | null> {
  const projectDoc = await getDoc(doc(db, "projects", projectId))
  if (projectDoc.exists()) {
    return { ...(projectDoc.data() as Project), id: projectDoc.id }
  }
  return null
}

export async function updateProject(projectId: string, updates: Partial<Project>): Promise<void> {
  await updateDoc(doc(db, "projects", projectId), {
    ...updates,
    updatedAt: Timestamp.now(),
  })
}

export async function deleteProject(projectId: string): Promise<void> {
  const batch = writeBatch(db)

  // Delete the project
  batch.delete(doc(db, "projects", projectId))

  // Delete all comments associated with the project
  const commentsQuery = query(collection(db, "comments"), where("projectId", "==", projectId))
  const commentsSnapshot = await getDocs(commentsQuery)
  commentsSnapshot.docs.forEach((commentDoc) => {
    batch.delete(commentDoc.ref)
  })

  // Delete all likes associated with the project
  const likesQuery = query(collection(db, "likes"), where("projectId", "==", projectId))
  const likesSnapshot = await getDocs(likesQuery)
  likesSnapshot.docs.forEach((likeDoc) => {
    batch.delete(likeDoc.ref)
  })

  await batch.commit()
}

// Likes
export async function toggleProjectLike(userId: string, projectId: string): Promise<boolean> {
  const likeRef = doc(db, "likes", `${userId}_${projectId}`)
  const likeDoc = await getDoc(likeRef)
  const projectRef = doc(db, "projects", projectId)

  const batch = writeBatch(db)

  if (likeDoc.exists()) {
    // Unlike
    batch.delete(likeRef)
    const project = await getProject(projectId)
    if (project) {
      batch.update(projectRef, { likes: Math.max(0, project.likes - 1) })
    }
    await batch.commit()
    return false
  } else {
    // Like
    batch.set(likeRef, { userId, projectId, createdAt: Timestamp.now() })
    const project = await getProject(projectId)
    if (project) {
      batch.update(projectRef, { likes: project.likes + 1 })
    }
    await batch.commit()
    return true
  }
}

export async function isProjectLikedByUser(userId: string, projectId: string): Promise<boolean> {
  const likeDoc = await getDoc(doc(db, "likes", `${userId}_${projectId}`))
  return likeDoc.exists()
}

export async function getProjectLikes(projectId: string): Promise<number> {
  const project = await getProject(projectId)
  return project?.likes || 0
}

// Comments
export async function addComment(projectId: string, userId: string, content: string): Promise<string> {
  const commentsCollection = collection(db, "comments")
  const newCommentRef = await addDoc(commentsCollection, {
    projectId,
    userId,
    content,
    likes: 0,
    createdAt: Timestamp.now(),
    updatedAt: Timestamp.now(),
  })

  // Update comment count
  const projectRef = doc(db, "projects", projectId)
  const project = await getProject(projectId)
  if (project) {
    await updateDoc(projectRef, { commentCount: project.commentCount + 1 })
  }

  return newCommentRef.id
}

export async function getProjectComments(projectId: string): Promise<Comment[]> {
  const commentsQuery = query(collection(db, "comments"), where("projectId", "==", projectId))
  const snapshot = await getDocs(commentsQuery)
  return snapshot.docs.map((doc) => ({
    ...(doc.data() as Comment),
    id: doc.id,
  }))
}

export async function deleteComment(commentId: string, projectId: string): Promise<void> {
  const batch = writeBatch(db)

  batch.delete(doc(db, "comments", commentId))

  const project = await getProject(projectId)
  if (project) {
    batch.update(doc(db, "projects", projectId), {
      commentCount: Math.max(0, project.commentCount - 1),
    })
  }

  await batch.commit()
}

export async function toggleCommentLike(userId: string, commentId: string): Promise<boolean> {
  const likeRef = doc(db, "commentLikes", `${userId}_${commentId}`)
  const likeDoc = await getDoc(likeRef)
  const commentRef = doc(db, "comments", commentId)

  const batch = writeBatch(db)

  if (likeDoc.exists()) {
    batch.delete(likeRef)
    const commentDoc = await getDoc(commentRef)
    if (commentDoc.exists()) {
      const comment = commentDoc.data() as Comment
      batch.update(commentRef, { likes: Math.max(0, comment.likes - 1) })
    }
    await batch.commit()
    return false
  } else {
    batch.set(likeRef, { userId, commentId, createdAt: Timestamp.now() })
    const commentDoc = await getDoc(commentRef)
    if (commentDoc.exists()) {
      const comment = commentDoc.data() as Comment
      batch.update(commentRef, { likes: comment.likes + 1 })
    }
    await batch.commit()
    return true
  }
}

// Follows
export async function followUser(followerId: string, followingId: string): Promise<void> {
  const followRef = doc(db, "follows", `${followerId}_${followingId}`)
  const userRef = doc(db, "users", followingId)
  const followerRef = doc(db, "users", followerId)

  const batch = writeBatch(db)

  batch.set(followRef, { followerId, followingId, createdAt: Timestamp.now() })

  const userDoc = await getDoc(userRef)
  if (userDoc.exists()) {
    const user = userDoc.data()
    batch.update(userRef, { followers: (user.followers || 0) + 1 })
  }

  const followerDoc = await getDoc(followerRef)
  if (followerDoc.exists()) {
    const follower = followerDoc.data()
    batch.update(followerRef, { following: (follower.following || 0) + 1 })
  }

  await batch.commit()
}

export async function unfollowUser(followerId: string, followingId: string): Promise<void> {
  const followRef = doc(db, "follows", `${followerId}_${followingId}`)
  const userRef = doc(db, "users", followingId)
  const followerRef = doc(db, "users", followerId)

  const batch = writeBatch(db)

  batch.delete(followRef)

  const userDoc = await getDoc(userRef)
  if (userDoc.exists()) {
    const user = userDoc.data()
    batch.update(userRef, { followers: Math.max(0, (user.followers || 0) - 1) })
  }

  const followerDoc = await getDoc(followerRef)
  if (followerDoc.exists()) {
    const follower = followerDoc.data()
    batch.update(followerRef, { following: Math.max(0, (follower.following || 0) - 1) })
  }

  await batch.commit()
}

export async function isFollowing(followerId: string, followingId: string): Promise<boolean> {
  const followDoc = await getDoc(doc(db, "follows", `${followerId}_${followingId}`))
  return followDoc.exists()
}

export async function getFollowers(userId: string): Promise<string[]> {
  const followersQuery = query(collection(db, "follows"), where("followingId", "==", userId))
  const snapshot = await getDocs(followersQuery)
  return snapshot.docs.map((doc) => doc.data().followerId)
}

export async function getFollowing(userId: string): Promise<string[]> {
  const followingQuery = query(collection(db, "follows"), where("followerId", "==", userId))
  const snapshot = await getDocs(followingQuery)
  return snapshot.docs.map((doc) => doc.data().followingId)
}

// Project Ratings
export async function rateProject(userId: string, projectId: string, rating: number): Promise<void> {
  const ratingRef = doc(db, "projectRatings", `${userId}_${projectId}`)
  const projectRef = doc(db, "projects", projectId)

  const batch = writeBatch(db)

  batch.set(ratingRef, { userId, projectId, rating, createdAt: Timestamp.now() }, { merge: true })

  const project = await getProject(projectId)
  if (project) {
    const allRatings = await getProjectRatings(projectId)
    const totalRating = allRatings.reduce((sum, r) => sum + r.rating, 0)
    const averageRating = allRatings.length > 0 ? totalRating / allRatings.length : 0

    batch.update(projectRef, {
      rating: averageRating,
      totalRatings: allRatings.length,
    })
  }

  await batch.commit()
}

export async function getProjectRatings(projectId: string): Promise<any[]> {
  const ratingsQuery = query(collection(db, "projectRatings"), where("projectId", "==", projectId))
  const snapshot = await getDocs(ratingsQuery)
  return snapshot.docs.map((doc) => doc.data())
}

export async function getUserProjectRating(userId: string, projectId: string): Promise<number | null> {
  const ratingDoc = await getDoc(doc(db, "projectRatings", `${userId}_${projectId}`))
  if (ratingDoc.exists()) {
    return ratingDoc.data().rating
  }
  return null
}

// Follower and Following Details
export async function getFollowersDetails(userId: string): Promise<UserProfile[]> {
  const followerIds = await getFollowers(userId)
  const details: UserProfile[] = []

  for (const followerId of followerIds) {
    const userDoc = await getDoc(doc(db, "users", followerId))
    if (userDoc.exists()) {
      details.push({ ...userDoc.data(), uid: followerId } as UserProfile)
    }
  }

  return details
}

export async function getFollowingDetails(userId: string): Promise<UserProfile[]> {
  const followingIds = await getFollowing(userId)
  const details: UserProfile[] = []

  for (const followingId of followingIds) {
    const userDoc = await getDoc(doc(db, "users", followingId))
    if (userDoc.exists()) {
      details.push({ ...userDoc.data(), uid: followingId } as UserProfile)
    }
  }

  return details
}

export async function createSolution(
  challengeId: string,
  userId: string,
  title: string,
  description: string,
  code?: string,
  codeLanguage?: string,
  files?: SolutionFile[],
): Promise<string> {
  const solutionsCollection = collection(db, "solutions")
  const newSolutionRef = await addDoc(solutionsCollection, {
    challengeId,
    userId,
    title,
    description,
    code: code || "",
    codeLanguage: codeLanguage || "javascript",
    files: files || [],
    likes: 0,
    rating: 0,
    totalRatings: 0,
    commentCount: 0,
    createdAt: Timestamp.now(),
    updatedAt: Timestamp.now(),
  })
  return newSolutionRef.id
}

export async function getSolutionsByChallenge(challengeId: string): Promise<Solution[]> {
  const solutionsQuery = query(collection(db, "solutions"), where("challengeId", "==", challengeId))
  const snapshot = await getDocs(solutionsQuery)
  return snapshot.docs.map((doc) => ({
    ...(doc.data() as Solution),
    id: doc.id,
  }))
}

export async function getSolutionsByUserAndChallenge(userId: string, challengeId: string): Promise<Solution[]> {
  const solutionsQuery = query(
    collection(db, "solutions"),
    where("userId", "==", userId),
    where("challengeId", "==", challengeId),
  )
  const snapshot = await getDocs(solutionsQuery)
  return snapshot.docs.map((doc) => ({
    ...(doc.data() as Solution),
    id: doc.id,
  }))
}

export async function getSolution(solutionId: string): Promise<Solution | null> {
  const solutionDoc = await getDoc(doc(db, "solutions", solutionId))
  if (solutionDoc.exists()) {
    return { ...(solutionDoc.data() as Solution), id: solutionDoc.id }
  }
  return null
}

export async function deleteSolution(solutionId: string): Promise<void> {
  const batch = writeBatch(db)
  batch.delete(doc(db, "solutions", solutionId))

  // Delete all comments for this solution
  const commentsQuery = query(collection(db, "solutionComments"), where("solutionId", "==", solutionId))
  const commentsSnapshot = await getDocs(commentsQuery)
  commentsSnapshot.docs.forEach((commentDoc) => {
    batch.delete(commentDoc.ref)
  })

  // Delete all likes for this solution
  const likesQuery = query(collection(db, "solutionLikes"), where("solutionId", "==", solutionId))
  const likesSnapshot = await getDocs(likesQuery)
  likesSnapshot.docs.forEach((likeDoc) => {
    batch.delete(likeDoc.ref)
  })

  await batch.commit()
}

export async function toggleSolutionLike(userId: string, solutionId: string): Promise<boolean> {
  const likeRef = doc(db, "solutionLikes", `${userId}_${solutionId}`)
  const likeDoc = await getDoc(likeRef)
  const solutionRef = doc(db, "solutions", solutionId)

  const batch = writeBatch(db)

  if (likeDoc.exists()) {
    batch.delete(likeRef)
    const solution = await getSolution(solutionId)
    if (solution) {
      batch.update(solutionRef, { likes: Math.max(0, solution.likes - 1) })
    }
    await batch.commit()
    return false
  } else {
    batch.set(likeRef, { userId, solutionId, createdAt: Timestamp.now() })
    const solution = await getSolution(solutionId)
    if (solution) {
      batch.update(solutionRef, { likes: solution.likes + 1 })
    }
    await batch.commit()
    return true
  }
}

export async function isSolutionLikedByUser(userId: string, solutionId: string): Promise<boolean> {
  const likeDoc = await getDoc(doc(db, "solutionLikes", `${userId}_${solutionId}`))
  return likeDoc.exists()
}

export async function rateSolution(userId: string, solutionId: string, rating: number): Promise<void> {
  const ratingRef = doc(db, "solutionRatings", `${userId}_${solutionId}`)
  const solutionRef = doc(db, "solutions", solutionId)

  const batch = writeBatch(db)
  batch.set(ratingRef, { userId, solutionId, rating, createdAt: Timestamp.now() }, { merge: true })

  const allRatings = await getSolutionRatings(solutionId)
  const existingRating = allRatings.find((r) => r.userId === userId)
  const updatedRatings = existingRating
    ? allRatings.map((r) => (r.userId === userId ? { ...r, rating } : r))
    : [...allRatings, { userId, rating }]

  const totalRating = updatedRatings.reduce((sum, r) => sum + r.rating, 0)
  const averageRating = updatedRatings.length > 0 ? totalRating / updatedRatings.length : 0

  batch.update(solutionRef, {
    rating: averageRating,
    totalRatings: updatedRatings.length,
  })

  await batch.commit()
}

export async function getSolutionRatings(solutionId: string): Promise<any[]> {
  const ratingsQuery = query(collection(db, "solutionRatings"), where("solutionId", "==", solutionId))
  const snapshot = await getDocs(ratingsQuery)
  return snapshot.docs.map((doc) => doc.data())
}

export async function getUserSolutionRating(userId: string, solutionId: string): Promise<number | null> {
  const ratingDoc = await getDoc(doc(db, "solutionRatings", `${userId}_${solutionId}`))
  if (ratingDoc.exists()) {
    return ratingDoc.data().rating
  }
  return null
}

export async function addSolutionComment(solutionId: string, userId: string, content: string): Promise<string> {
  const commentsCollection = collection(db, "solutionComments")
  const newCommentRef = await addDoc(commentsCollection, {
    solutionId,
    userId,
    content,
    likes: 0,
    createdAt: Timestamp.now(),
  })

  const solutionRef = doc(db, "solutions", solutionId)
  const solution = await getSolution(solutionId)
  if (solution) {
    await updateDoc(solutionRef, { commentCount: solution.commentCount + 1 })
  }

  return newCommentRef.id
}

export async function getSolutionComments(solutionId: string): Promise<any[]> {
  const commentsQuery = query(collection(db, "solutionComments"), where("solutionId", "==", solutionId))
  const snapshot = await getDocs(commentsQuery)
  return snapshot.docs.map((doc) => ({
    ...doc.data(),
    id: doc.id,
  }))
}
