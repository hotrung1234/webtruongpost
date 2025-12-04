import { type NextRequest, NextResponse } from "next/server"

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { apiKey } = body

    if (!apiKey) {
      return NextResponse.json({ error: "API Key là bắt buộc" }, { status: 400 })
    }

    const usageUrl = `https://api.apify.com/v2/users/me/usage/monthly?token=${apiKey}`

    const usageResponse = await fetch(usageUrl, {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
      },
    })

    if (!usageResponse.ok) {
      const errorData = await usageResponse.json().catch(() => ({}))
      console.error("[v0] Apify usage error:", errorData)
      throw new Error("Không thể lấy thông tin credits. Kiểm tra API Key.")
    }

    const usageData = await usageResponse.json()
    console.log("[v0] Apify usage data:", usageData)

    // monthlyUsageLimitUsd is the limit, current.usd is what's been used
    const limitUsd = usageData.data?.limits?.monthlyUsageLimitUsd || 5
    const usedUsd = usageData.data?.current?.usd || 0
    const remainingCredits = Math.max(0, limitUsd - usedUsd)

    return NextResponse.json({
      credits: remainingCredits,
      used: usedUsd,
      limit: limitUsd,
    })
  } catch (error) {
    console.error("[v0] Credits endpoint error:", error)
    const errorMessage = error instanceof Error ? error.message : "Lỗi không xác định"
    return NextResponse.json({ error: errorMessage }, { status: 500 })
  }
}
