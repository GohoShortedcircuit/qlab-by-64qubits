import { collection, query, where, getDocs, doc, writeBatch, Timestamp, deleteDoc } from "firebase/firestore"
import { db } from "./firebase"

export interface Notification {
  id: string
  userId: string
  type: "like" | "comment" | "follow" | "rating"
  fromUserId: string
  projectId?: string
  commentId?: string
  message: string
  read: boolean
  createdAt: Date
}

export async function createNotification(
  userId: string,
  type: Notification["type"],
  fromUserId: string,
  message: string,
  projectId?: string,
  commentId?: string,
): Promise<void> {
  const notificationsCollection = collection(db, "notifications")
  const batch = writeBatch(db)

  batch.set(doc(notificationsCollection), {
    userId,
    type,
    fromUserId,
    projectId,
    commentId,
    message,
    read: false,
    createdAt: Timestamp.now(),
  })

  await batch.commit()
}

export async function getUserNotifications(userId: string): Promise<Notification[]> {
  const notificationsQuery = query(collection(db, "notifications"), where("userId", "==", userId))
  const snapshot = await getDocs(notificationsQuery)

  return snapshot.docs.map((doc) => ({
    ...(doc.data() as Notification),
    id: doc.id,
  }))
}

export async function markNotificationAsRead(notificationId: string): Promise<void> {
  const notificationRef = doc(db, "notifications", notificationId)
  const batch = writeBatch(db)

  batch.update(notificationRef, { read: true })

  await batch.commit()
}

export async function deleteNotification(notificationId: string): Promise<void> {
  await deleteDoc(doc(db, "notifications", notificationId))
}

export async function getUnreadNotificationCount(userId: string): Promise<number> {
  const notificationsQuery = query(
    collection(db, "notifications"),
    where("userId", "==", userId),
    where("read", "==", false),
  )
  const snapshot = await getDocs(notificationsQuery)
  return snapshot.size
}
