import Link from "next/link"

export function Footer() {
  return (
    <footer className="mt-20 border-t border-border/50 backdrop-blur-xl bg-background/70">
      <div className="max-w-7xl mx-auto px-4 py-12">
        <div className="grid md:grid-cols-3 gap-8 mb-8">
          {/* Brand Section */}
          <div>
            <div className="flex items-center gap-3 mb-4">
              <img src="/images/64qubits-logo.jpeg" alt="64qubits" className="h-8 w-auto" />
              <span className="font-bold text-lg bg-gradient-to-r from-purple-400 via-pink-400 to-cyan-400 bg-clip-text text-transparent">
                Q Lab
              </span>
            </div>
            <p className="text-foreground/70 text-sm">Community Innovation Hub built with trust and collaboration.</p>
          </div>

          {/* Quick Links */}
          <div>
            <h3 className="font-semibold mb-4 text-purple-400">Quick Links</h3>
            <ul className="space-y-2 text-sm">
              <li>
                <Link href="/" className="text-foreground/70 hover:text-purple-400 transition-colors">
                  Home
                </Link>
              </li>
              <li>
                <Link href="/projects" className="text-foreground/70 hover:text-pink-400 transition-colors">
                  Projects
                </Link>
              </li>
              <li>
                <Link href="/explore" className="text-foreground/70 hover:text-cyan-400 transition-colors">
                  Explore
                </Link>
              </li>
            </ul>
          </div>

          {/* Team Info */}
          <div>
            <h3 className="font-semibold mb-4 text-cyan-400">Built By</h3>
            <div className="flex items-center gap-3 mb-3">
              <img src="/images/64qubits-logo.jpeg" alt="64qubits Team" className="h-12 w-auto rounded-lg" />
            </div>
            <p className="text-foreground/70 text-sm">
              Crafted with innovation by the <span className="text-purple-400 font-semibold">64qubits</span> team
            </p>
          </div>
        </div>

        {/* Copyright */}
        <div className="pt-8 border-t border-border/30 text-center text-sm text-foreground/50">
          <p>&copy; {new Date().getFullYear()} Q Lab by 64qubits. All rights reserved.</p>
        </div>
      </div>
    </footer>
  )
}
