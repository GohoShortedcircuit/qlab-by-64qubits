import { type NextRequest, NextResponse } from "next/server"
import { getAuth } from "firebase-admin/auth"
import { initializeApp, cert } from "firebase-admin/app"

// Initialize Firebase Admin SDK
const adminApp = initializeApp({
  credential: cert({
    projectId: process.env.FIREBASE_PROJECT_ID,
    clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
    privateKey: process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, "\n"),
  } as any),
})

const adminAuth = getAuth(adminApp)

export async function POST(request: NextRequest) {
  try {
    const { code } = await request.json()

    // Exchange GitHub code for user data
    const tokenResponse = await fetch("https://github.com/login/oauth/access_token", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify({
        client_id: process.env.NEXT_PUBLIC_GITHUB_CLIENT_ID,
        client_secret: process.env.GITHUB_CLIENT_SECRET,
        code,
      }),
    })

    const tokenData = await tokenResponse.json()
    if (!tokenData.access_token) {
      return NextResponse.json({ error: "Failed to get access token" }, { status: 400 })
    }

    // Get GitHub user info
    const userResponse = await fetch("https://api.github.com/user", {
      headers: {
        Authorization: `token ${tokenData.access_token}`,
      },
    })

    const githubUser = await userResponse.json()

    // Create or update Firebase user
    let firebaseUser
    try {
      firebaseUser = await adminAuth.getUserByEmail(githubUser.email || `${githubUser.login}@github.local`)
      await adminAuth.updateUser(firebaseUser.uid, {
        displayName: githubUser.name || githubUser.login,
        photoURL: githubUser.avatar_url,
      })
    } catch (error) {
      // User doesn't exist, create new one
      firebaseUser = await adminAuth.createUser({
        email: githubUser.email || `${githubUser.login}@github.local`,
        displayName: githubUser.name || githubUser.login,
        photoURL: githubUser.avatar_url,
      })
    }

    // Generate custom token
    const customToken = await adminAuth.createCustomToken(firebaseUser.uid)

    return NextResponse.json({
      token: customToken,
      user: {
        uid: firebaseUser.uid,
        email: firebaseUser.email,
        displayName: firebaseUser.displayName,
        photoURL: firebaseUser.photoURL,
        githubUsername: githubUser.login,
        githubId: githubUser.id,
      },
    })
  } catch (error) {
    console.error("OAuth error:", error)
    return NextResponse.json({ error: "Authentication failed" }, { status: 500 })
  }
}
