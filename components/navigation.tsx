"use client"

import { useState } from "react"
import { useAuth } from "@/lib/auth-context"
import { useRouter } from "next/navigation"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { NotificationBell } from "@/components/notification-bell"

export function Navigation() {
  const { user, signOut } = useAuth()
  const router = useRouter()
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)

  const handleSignOut = async () => {
    await signOut()
    router.push("/")
    setMobileMenuOpen(false)
  }

  const closeMobileMenu = () => setMobileMenuOpen(false)

  return (
    <nav className="border-b border-border/50 sticky top-0 z-50 backdrop-blur-xl bg-background/70 shadow-lg animate-fade-slide-in">
      <div className="max-w-7xl mx-auto px-4 py-3 md:py-4 flex items-center justify-between">
        {/* Logo with gradient */}
        <Link
          href="/"
          className="flex items-center gap-2 md:gap-3 hover:scale-105 transition-transform"
          onClick={closeMobileMenu}
        >
          <img src="/images/64qubits-logo.jpeg" alt="64qubits" className="h-8 md:h-10 w-auto" />
          <span className="font-bold text-lg md:text-xl bg-gradient-to-r from-purple-400 via-pink-400 to-cyan-400 bg-clip-text text-transparent">
            Q Lab
          </span>
        </Link>

        <div className="hidden lg:flex items-center gap-6">
          <Link href="/" className="text-foreground/70 hover:text-purple-400 transition-colors font-medium">
            Home
          </Link>
          <Link href="/challenges" className="text-foreground/70 hover:text-pink-400 transition-colors font-medium">
            Challenges
          </Link>
          <Link href="/explore" className="text-foreground/70 hover:text-cyan-400 transition-colors font-medium">
            Explore
          </Link>
          <Link href="/feedback" className="text-foreground/70 hover:text-green-400 transition-colors font-medium">
            Feedback
          </Link>
          <Link href="/faq" className="text-foreground/70 hover:text-orange-400 transition-colors font-medium">
            FAQ
          </Link>
        </div>

        <div className="hidden md:flex items-center gap-3 lg:gap-4">
          {user ? (
            <>
              <NotificationBell />
              <Link href={`/profile/${user.uid}`}>
                <Button
                  variant="outline"
                  size="sm"
                  className="backdrop-blur-sm border-purple-500/50 hover:bg-purple-500/10 bg-transparent"
                >
                  Profile
                </Button>
              </Link>
              <Link href="/challenges/create">
                <Button
                  size="sm"
                  className="bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700"
                >
                  Create
                </Button>
              </Link>
              <Button
                onClick={handleSignOut}
                variant="outline"
                size="sm"
                className="backdrop-blur-sm border-foreground/20 hover:bg-foreground/5 bg-transparent"
              >
                Sign Out
              </Button>
            </>
          ) : (
            <>
              <Link href="/auth/login">
                <Button
                  variant="outline"
                  size="sm"
                  className="backdrop-blur-sm border-foreground/20 hover:bg-foreground/5 bg-transparent"
                >
                  Sign In
                </Button>
              </Link>
              <Link href="/auth/signup">
                <Button
                  size="sm"
                  className="bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700"
                >
                  Get Started
                </Button>
              </Link>
            </>
          )}
        </div>

        <div className="flex md:hidden items-center gap-2">
          {user && <NotificationBell />}
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="p-2 rounded-lg hover:bg-white/10 transition-colors"
            aria-label="Toggle menu"
          >
            {mobileMenuOpen ? (
              <svg
                xmlns="http://www.w3.org/2000/svg"
                className="h-6 w-6"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            ) : (
              <svg
                xmlns="http://www.w3.org/2000/svg"
                className="h-6 w-6"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
              </svg>
            )}
          </button>
        </div>
      </div>

      {mobileMenuOpen && (
        <div className="md:hidden border-t border-border/50 bg-background/95 backdrop-blur-xl animate-fade-slide-in">
          <div className="max-w-7xl mx-auto px-4 py-4 space-y-3">
            {/* Navigation Links */}
            <div className="grid grid-cols-2 gap-2">
              <Link
                href="/"
                onClick={closeMobileMenu}
                className="p-3 rounded-lg bg-purple-500/10 hover:bg-purple-500/20 text-center font-medium transition-colors"
              >
                Home
              </Link>
              <Link
                href="/challenges"
                onClick={closeMobileMenu}
                className="p-3 rounded-lg bg-pink-500/10 hover:bg-pink-500/20 text-center font-medium transition-colors"
              >
                Challenges
              </Link>
              <Link
                href="/explore"
                onClick={closeMobileMenu}
                className="p-3 rounded-lg bg-cyan-500/10 hover:bg-cyan-500/20 text-center font-medium transition-colors"
              >
                Explore
              </Link>
              <Link
                href="/feedback"
                onClick={closeMobileMenu}
                className="p-3 rounded-lg bg-green-500/10 hover:bg-green-500/20 text-center font-medium transition-colors"
              >
                Feedback
              </Link>
              <Link
                href="/faq"
                onClick={closeMobileMenu}
                className="col-span-2 p-3 rounded-lg bg-orange-500/10 hover:bg-orange-500/20 text-center font-medium transition-colors"
              >
                FAQ
              </Link>
            </div>

            {/* Auth Actions */}
            <div className="pt-3 border-t border-border/50 space-y-2">
              {user ? (
                <>
                  <Link href={`/profile/${user.uid}`} onClick={closeMobileMenu} className="block">
                    <Button
                      variant="outline"
                      className="w-full backdrop-blur-sm border-purple-500/50 hover:bg-purple-500/10 bg-transparent"
                    >
                      My Profile
                    </Button>
                  </Link>
                  <Link href="/challenges/create" onClick={closeMobileMenu} className="block">
                    <Button className="w-full bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700">
                      Create Challenge
                    </Button>
                  </Link>
                  <Button
                    onClick={handleSignOut}
                    variant="outline"
                    className="w-full backdrop-blur-sm border-foreground/20 hover:bg-foreground/5 bg-transparent"
                  >
                    Sign Out
                  </Button>
                </>
              ) : (
                <>
                  <Link href="/auth/login" onClick={closeMobileMenu} className="block">
                    <Button
                      variant="outline"
                      className="w-full backdrop-blur-sm border-foreground/20 hover:bg-foreground/5 bg-transparent"
                    >
                      Sign In
                    </Button>
                  </Link>
                  <Link href="/auth/signup" onClick={closeMobileMenu} className="block">
                    <Button className="w-full bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700">
                      Get Started
                    </Button>
                  </Link>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </nav>
  )
}
