import { collection, query, where, getDocs, doc, getDoc, writeBatch, Timestamp } from "firebase/firestore"
import { db } from "./firebase"
import type { TrustScore, UserProfile } from "./types"

export async function submitTrustScore(
  raterId: string,
  ratedUserId: string,
  score: number,
  comment?: string,
): Promise<void> {
  if (score < 1 || score > 5) {
    throw new Error("Score must be between 1 and 5")
  }

  // Check if user already rated this user
  const existingQuery = query(
    collection(db, "trustScores"),
    where("raterId", "==", raterId),
    where("ratedUserId", "==", ratedUserId),
  )

  const existingSnap = await getDocs(existingQuery)

  const batch = writeBatch(db)
  const userRef = doc(db, "users", ratedUserId)

  if (existingSnap.size > 0) {
    // Update existing rating
    const existingDoc = existingSnap.docs[0]
    const oldScore = (existingDoc.data() as TrustScore).score

    batch.update(existingDoc.ref, {
      score,
      comment,
      createdAt: Timestamp.now(),
    })

    // Recalculate trust score
    const userDoc = await getDoc(userRef)
    const user = userDoc.data() as UserProfile

    const newTotal = user.totalRatings
    const newSum = user.trustScore * newTotal - oldScore + score

    batch.update(userRef, {
      trustScore: Math.round((newSum / newTotal) * 100) / 100,
      averageRating: newSum / newTotal,
      updatedAt: Timestamp.now(),
    })
  } else {
    // Create new rating
    const scoresCollection = collection(db, "trustScores")
    const newScoreRef = doc(scoresCollection)

    batch.set(newScoreRef, {
      id: newScoreRef.id,
      raterId,
      ratedUserId,
      score,
      comment,
      createdAt: Timestamp.now(),
    })

    // Update user trust score
    const userDoc = await getDoc(userRef)
    const user = userDoc.data() as UserProfile

    const newTotal = user.totalRatings + 1
    const newSum = user.trustScore * user.totalRatings + score

    batch.update(userRef, {
      trustScore: Math.round((newSum / newTotal) * 100) / 100,
      averageRating: newSum / newTotal,
      totalRatings: newTotal,
      updatedAt: Timestamp.now(),
    })
  }

  await batch.commit()
}

export async function getTrustScoresForUser(userId: string): Promise<TrustScore[]> {
  const query_ref = query(collection(db, "trustScores"), where("ratedUserId", "==", userId))
  const snapshot = await getDocs(query_ref)
  return snapshot.docs.map((doc) => ({
    ...(doc.data() as TrustScore),
    id: doc.id,
  }))
}

export async function getUserTrustScore(userId: string): Promise<number> {
  const userDoc = await getDoc(doc(db, "users", userId))
  if (userDoc.exists()) {
    return (userDoc.data() as UserProfile).trustScore || 0
  }
  return 0
}

export async function calculateTrustScoreTrend(userId: string, days = 30): Promise<number> {
  const thirtyDaysAgo = new Date()
  thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - days)

  const recentScoresQuery = query(
    collection(db, "trustScores"),
    where("ratedUserId", "==", userId),
    where("createdAt", ">=", Timestamp.fromDate(thirtyDaysAgo)),
  )

  const snapshot = await getDocs(recentScoresQuery)
  const scores = snapshot.docs.map((doc) => (doc.data() as TrustScore).score)

  if (scores.length === 0) return 0

  const average = scores.reduce((a, b) => a + b, 0) / scores.length
  return Math.round(average * 100) / 100
}
