import { getDoc, doc, collection, query, where, getDocs } from "firebase/firestore"
import { db } from "./firebase"

export async function getProject(projectId: string) {
  try {
    const docRef = doc(db, "projects", projectId)
    const docSnap = await getDoc(docRef)
    if (docSnap.exists()) {
      return { id: docSnap.id, ...docSnap.data() }
    }
    return null
  } catch (error) {
    console.error("Error fetching project:", error)
    return null
  }
}

export async function getProjectComments(projectId: string) {
  try {
    const commentsRef = collection(db, "projects", projectId, "comments")
    const querySnapshot = await getDocs(commentsRef)
    return querySnapshot.docs.map((doc) => ({
      id: doc.id,
      ...doc.data(),
    }))
  } catch (error) {
    console.error("Error fetching comments:", error)
    return []
  }
}

export async function isProjectLikedByUser(projectId: string, userId: string) {
  try {
    const likesRef = collection(db, "projects", projectId, "likes")
    const q = query(likesRef, where("userId", "==", userId))
    const querySnapshot = await getDocs(q)
    return querySnapshot.docs.length > 0
  } catch (error) {
    console.error("Error checking if project is liked:", error)
    return false
  }
}
