import { type NextRequest, NextResponse } from "next/server"

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { apiKey, cookies, groupUrl, maxPosts, includeComments, includeLikes } = body

    console.log("[v0] Scrape request received for:", groupUrl)

    if (!apiKey && !cookies) {
      return NextResponse.json({ error: "API Key hoặc Cookies là bắt buộc" }, { status: 400 })
    }

    if (!groupUrl) {
      return NextResponse.json({ error: "URL nhóm Facebook là bắt buộc" }, { status: 400 })
    }

    const actorInput = {
      startUrls: [
        {
          url: groupUrl,
        },
      ],
      resultsLimit: Math.min(maxPosts, 200),
      viewOption: "CHRONOLOGICAL",
      ...(includeComments === false ? { skipComments: true } : {}),
      ...(includeLikes === false ? { skipLikes: true } : {}),
      ...(cookies ? { cookies } : {}),
    }

    console.log("[v0] Calling Apify with input:", {
      url: groupUrl,
      limit: actorInput.resultsLimit,
      comments: includeComments,
      likes: includeLikes,
    })

    const apifyUrl = `https://api.apify.com/v2/acts/2chN8UQcH1CfxLRNE/run-sync-get-dataset-items?token=${apiKey}`

    const apifyResponse = await fetch(apifyUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(actorInput),
    })

    if (!apifyResponse.ok) {
      const errorData = await apifyResponse.json().catch(() => ({}))
      console.error("[v0] Apify error response:", errorData)

      const errorMessage = errorData?.error?.message || `Lỗi Apify: ${apifyResponse.status}`
      const statusCode = apifyResponse.status === 402 ? 402 : apifyResponse.status === 401 ? 401 : 500

      return NextResponse.json({ error: errorMessage }, { status: statusCode })
    }

    const apifyData = await apifyResponse.json()
    console.log("[v0] Apify response received, items:", apifyData?.length || 0)

    // Transform Apify data to our format
    const posts = (apifyData || []).map((post: any, index: number) => {
      const transformed = {
        id: post.id || post.postUrl || `post-${index}`,
        text: post.postText || post.text || "",
        link: post.postUrl || post.url || "",
        timestamp: post.postDate || post.timestamp || new Date().toISOString(),
      } as any

      if (includeLikes !== false) {
        transformed.likes = post.likeCount || post.reactions || 0
      }
      if (includeComments !== false) {
        transformed.comments = post.commentCount || post.comments || 0
      }

      return transformed
    })

    console.log("[v0] Transformed posts:", posts.length)

    return NextResponse.json({
      posts: posts.slice(0, maxPosts),
      total: posts.length,
    })
  } catch (error) {
    console.error("[v0] Scrape error:", error)
    const errorMessage = error instanceof Error ? error.message : "Lỗi không xác định"
    return NextResponse.json({ error: errorMessage }, { status: 500 })
  }
}
