"use client"

import { useEffect, useState } from "react"
import { useAuth } from "@/lib/auth-context"
import { getUnreadNotificationCount } from "@/lib/notification-service"
import Link from "next/link"

export function NotificationBell() {
  const { user } = useAuth()
  const [unreadCount, setUnreadCount] = useState(0)

  useEffect(() => {
    if (!user) return

    const loadUnreadCount = async () => {
      try {
        const count = await getUnreadNotificationCount(user.uid)
        setUnreadCount(count)
      } catch (error) {
        console.error("Error loading unread count:", error)
      }
    }

    loadUnreadCount()

    // Check for new notifications every 30 seconds
    const interval = setInterval(loadUnreadCount, 30000)
    return () => clearInterval(interval)
  }, [user])

  if (!user) return null

  return (
    <Link href="/notifications" className="relative">
      <button className="p-2 hover:bg-primary/10 rounded-lg transition-colors">
        🔔
        {unreadCount > 0 && (
          <span className="absolute top-1 right-1 bg-red-500 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center">
            {unreadCount > 9 ? "9+" : unreadCount}
          </span>
        )}
      </button>
    </Link>
  )
}
