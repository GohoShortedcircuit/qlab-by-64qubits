"use client"

import { useState } from "react"
import { Card } from "@/components/ui/card"

const faqs = [
  {
    category: "Getting Started",
    questions: [
      {
        q: "What is Q Lab?",
        a: "Q Lab is a community innovation hub where creators and innovators can share challenges, earn trust scores, and collaborate on breakthrough ideas. Powered by 64qubits, it's designed to foster innovation through community engagement.",
      },
      {
        q: "How do I create an account?",
        a: "Click the 'Get Started' button on the homepage. You can sign up using your email address or connect with your GitHub account for quick registration.",
      },
      {
        q: "Is Q Lab free to use?",
        a: "Yes! Q Lab is completely free to use. You can create challenges, rate others' work, comment, and engage with the community at no cost.",
      },
    ],
  },
  {
    category: "Challenges",
    questions: [
      {
        q: "What is a Challenge?",
        a: "A Challenge is a project, idea, or innovation that you share with the community. It can include descriptions, code snippets, attached files, and more. Other users can rate, comment, and engage with your challenge.",
      },
      {
        q: "How do I create a Challenge?",
        a: "Click the 'Create' button in the navigation bar. Fill in the title, description, content, and optionally add code snippets and files. Once submitted, your challenge will be visible to the community.",
      },
      {
        q: "Can I attach files to my Challenge?",
        a: "Yes! You can attach various file types including images, PDFs, presentations (PPTX), code files (Python, JavaScript, etc.), and more. Simply drag and drop files or click to browse.",
      },
      {
        q: "How do ratings work?",
        a: "Users can rate challenges on a scale of 1-5 stars. The average rating is calculated and displayed on the challenge page. Higher-rated challenges appear more prominently in the trending section.",
      },
    ],
  },
  {
    category: "Trust Scores",
    questions: [
      {
        q: "What is a Trust Score?",
        a: "A Trust Score represents your reputation in the Q Lab community. It's calculated based on the ratings you receive from other users on your profile and challenges, reflecting the community's trust in your contributions.",
      },
      {
        q: "How can I improve my Trust Score?",
        a: "Create high-quality challenges, engage positively with the community, provide helpful comments, and consistently contribute valuable content. As others rate you positively, your Trust Score increases.",
      },
      {
        q: "Can my Trust Score decrease?",
        a: "Yes, if users give you lower ratings, your Trust Score may decrease. Focus on quality contributions to maintain and improve your score.",
      },
    ],
  },
  {
    category: "Community",
    questions: [
      {
        q: "How do I follow other users?",
        a: "Visit a user's profile and click the 'Follow' button. You'll see updates from people you follow and can easily access their new challenges.",
      },
      {
        q: "Can I comment on challenges?",
        a: "Yes! Every challenge has a comments section where you can share your thoughts, ask questions, or provide feedback. You must be signed in to comment.",
      },
      {
        q: "How do I report inappropriate content?",
        a: "Use the Feedback page to report any inappropriate content or behavior. Our team will review all reports and take appropriate action.",
      },
    ],
  },
  {
    category: "Technical",
    questions: [
      {
        q: "What programming languages are supported in the code editor?",
        a: "The code editor supports JavaScript, TypeScript, Python, Java, C++, C#, Go, Rust, HTML, CSS, SQL, and Bash. Select your language from the dropdown before writing code.",
      },
      {
        q: "What file types can I upload?",
        a: "You can upload virtually any file type including images (JPG, PNG, GIF), documents (PDF, DOCX), presentations (PPTX), code files (PY, JS, TS), archives (ZIP), and more.",
      },
      {
        q: "Is my data secure?",
        a: "Yes, we use Firebase for secure authentication and data storage. Your personal information is protected and we follow industry-standard security practices.",
      },
    ],
  },
]

export default function FAQPage() {
  const [openItems, setOpenItems] = useState<string[]>([])

  const toggleItem = (id: string) => {
    setOpenItems((prev) => (prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]))
  }

  const tileColors = ["tile-purple", "tile-cyan", "tile-pink", "tile-green", "tile-orange"]

  return (
    <div className="min-h-screen">
      <div className="max-w-4xl mx-auto px-4 py-12 animate-fade-slide-in">
        <h1 className="text-5xl font-bold mb-4 bg-gradient-to-r from-orange-400 via-pink-400 to-purple-400 bg-clip-text text-transparent">
          Frequently Asked Questions
        </h1>
        <p className="text-foreground/70 mb-12 text-lg">
          Find answers to common questions about Q Lab and how to get the most out of the platform.
        </p>

        <div className="space-y-8">
          {faqs.map((category, catIdx) => (
            <div
              key={category.category}
              className={`${tileColors[catIdx % 5]} rounded-2xl p-6 depth-card animate-fade-slide-up`}
              style={{ animationDelay: `${catIdx * 0.1}s` }}
            >
              <h2 className="text-2xl font-bold mb-6">{category.category}</h2>
              <div className="space-y-3">
                {category.questions.map((item, qIdx) => {
                  const itemId = `${catIdx}-${qIdx}`
                  const isOpen = openItems.includes(itemId)

                  return (
                    <div key={qIdx} className="bg-white/5 rounded-xl overflow-hidden border border-white/10">
                      <button
                        onClick={() => toggleItem(itemId)}
                        className="w-full px-5 py-4 text-left flex items-center justify-between hover:bg-white/5 transition-colors"
                      >
                        <span className="font-medium pr-4">{item.q}</span>
                        <span className={`text-xl transition-transform duration-300 ${isOpen ? "rotate-180" : ""}`}>
                          ▼
                        </span>
                      </button>
                      <div
                        className={`overflow-hidden transition-all duration-300 ${
                          isOpen ? "max-h-96 opacity-100" : "max-h-0 opacity-0"
                        }`}
                      >
                        <p className="px-5 pb-4 text-foreground/70 leading-relaxed">{item.a}</p>
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>
          ))}
        </div>

        {/* Contact Section */}
        <Card className="tile-purple rounded-2xl p-8 depth-card mt-12 text-center animate-fade-slide-up">
          <h3 className="text-2xl font-bold mb-4">Still have questions?</h3>
          <p className="text-foreground/70 mb-6">
            Can't find what you're looking for? Send us your feedback and we'll get back to you.
          </p>
          <a href="/feedback">
            <button className="px-8 py-3 bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 rounded-lg font-medium transition-all duration-300 hover:scale-105">
              Contact Us
            </button>
          </a>
        </Card>
      </div>
    </div>
  )
}
