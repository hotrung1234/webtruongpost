"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { AlertCircle, Loader2, Download, Settings } from "lucide-react"
import { Alert, AlertDescription } from "@/components/ui/alert"
import GroupManager, { type GroupItem } from "@/components/group-manager"
import PostsList from "@/components/posts-list"
import SettingsModal from "@/components/settings-modal"

interface Post {
  id: string
  text: string
  link: string
  timestamp: string
  likes?: number
  comments?: number
  groupUrl?: string
}

export default function Home() {
  const [groups, setGroups] = useState<GroupItem[]>([])
  const [postCount, setPostCount] = useState(10)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState("")
  const [posts, setPosts] = useState<Post[]>([])
  const [scrapingStatus, setScrapingStatus] = useState("")
  const [includeComments, setIncludeComments] = useState(true)
  const [includeLikes, setIncludeLikes] = useState(true)
  const [settingsOpen, setSettingsOpen] = useState(false)

  // Load groups from localStorage on mount
  useEffect(() => {
    const savedGroups = localStorage.getItem("facebook_groups")
    if (savedGroups) {
      setGroups(JSON.parse(savedGroups))
    } else {
      // Set default group
      setGroups([
        {
          id: "1",
          url: "https://www.facebook.com/groups/stablediffusion.vn",
          selected: true,
        },
      ])
    }
  }, [])

  // Save groups to localStorage when changed
  useEffect(() => {
    if (groups.length > 0) {
      localStorage.setItem("facebook_groups", JSON.stringify(groups))
    }
  }, [groups])

  const handleScrape = async () => {
    const selectedGroups = groups.filter((g) => g.selected)
    if (selectedGroups.length === 0) {
      setError("Vui lòng chọn ít nhất một nhóm để quét")
      return
    }

    const apiKeysStr = localStorage.getItem("apify_keys")
    const apiKeys = apiKeysStr ? JSON.parse(apiKeysStr) : []
    const useCookies = localStorage.getItem("use_cookies") === "true"
    const cookies = localStorage.getItem("facebook_cookies") || ""

    if (apiKeys.length === 0 && !useCookies) {
      setError("Vui lòng cấu hình Apify API Key hoặc Cookies trong cài đặt")
      return
    }

    if (postCount < 1 || postCount > 1000) {
      setError("Số lượng bài viết phải từ 1 đến 1000")
      return
    }

    setLoading(true)
    setError("")
    setPosts([])
    setScrapingStatus("Đang bắt đầu...")

    try {
      const allPosts: Post[] = []
      let currentApiKeyIndex = 0

      console.log("[v0] Starting scrape for", selectedGroups.length, "groups with", apiKeys.length, "API keys")

      for (let i = 0; i < selectedGroups.length; i++) {
        const group = selectedGroups[i]
        console.log("[v0] Processing group", i + 1, "of", selectedGroups.length, ":", group.url)

        setScrapingStatus(`Đang lấy từ nhóm ${i + 1}/${selectedGroups.length}: ${group.url}...`)

        let success = false
        let lastError = ""

        for (let keyAttempt = 0; keyAttempt < apiKeys.length; keyAttempt++) {
          if (success) break

          const currentApiKey = apiKeys[currentApiKeyIndex % apiKeys.length]
          console.log(`[v0] Attempting with API key ${currentApiKeyIndex + 1}/${apiKeys.length}`)

          try {
            const response = await fetch("/api/scrape", {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
              },
              body: JSON.stringify({
                apiKey: currentApiKey,
                cookies: useCookies ? cookies : null,
                groupUrl: group.url,
                maxPosts: postCount,
                includeComments: includeComments,
                includeLikes: includeLikes,
              }),
            })

            const data = await response.json()
            console.log("[v0] Response status:", response.status)

            if (!response.ok) {
              lastError = data.error || `Lỗi: ${response.status}`
              console.error(`[v0] API key ${currentApiKeyIndex + 1} failed:`, lastError)

              if (lastError.includes("credit") || lastError.includes("limit") || response.status === 402) {
                console.log("[v0] Switching to next API key due to credit issue")
                currentApiKeyIndex++
                continue
              }

              break
            }

            const postsWithGroup = (data.posts || []).map((post: Post) => ({
              ...post,
              groupUrl: group.url,
            }))

            console.log("[v0] Got", postsWithGroup.length, "posts from group", i + 1)
            allPosts.push(...postsWithGroup)
            setPosts([...allPosts])
            success = true
            break
          } catch (groupError) {
            lastError = groupError instanceof Error ? groupError.message : "Lỗi không xác định"
            console.error(`[v0] Error with API key ${currentApiKeyIndex + 1}:`, groupError)
            currentApiKeyIndex++
          }
        }

        if (!success) {
          console.error("[v0] All API keys failed for group", i + 1)
          setScrapingStatus(`⚠️ Lỗi ở nhóm ${i + 1}: ${lastError}. Tiếp tục với nhóm tiếp theo...`)
        } else {
          setScrapingStatus(`✓ Lấy thành công từ nhóm ${i + 1}/${selectedGroups.length}`)
        }

        if (i < selectedGroups.length - 1) {
          console.log("[v0] Waiting 2 seconds before next group...")
          await new Promise((resolve) => setTimeout(resolve, 2000))
        }
      }

      console.log("[v0] Scraping complete. Total posts:", allPosts.length)
      setScrapingStatus(`Thành công! Lấy được ${allPosts.length} bài viết từ ${selectedGroups.length} nhóm`)
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : "Lỗi không xác định"
      console.error("[v0] Scrape error:", err)
      setError(errorMessage)
      setScrapingStatus("")
    } finally {
      setLoading(false)
    }
  }

  const exportToExcel = async () => {
    try {
      const script = document.createElement("script")
      script.src = "https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.min.js"
      script.onload = () => {
        const XLSX = (window as any).XLSX

        const worksheetData = posts.map((p) => {
          const row: any = {
            Nhóm: p.groupUrl || "N/A",
            "Tiêu đề": p.text,
            Link: p.link,
            "Thời gian": new Date(p.timestamp).toLocaleString("vi-VN"),
          }
          if (includeLikes && p.likes !== undefined) {
            row["Lượt thích"] = p.likes
          }
          if (includeComments && p.comments !== undefined) {
            row["Bình luận"] = p.comments
          }
          return row
        })

        const worksheet = XLSX.utils.json_to_sheet(worksheetData)
        const workbook = XLSX.utils.book_new()
        XLSX.utils.book_append_sheet(workbook, worksheet, "Bài viết")

        worksheet["!cols"] = [
          { wch: 30 },
          { wch: 50 },
          { wch: 40 },
          { wch: 20 },
          ...(includeLikes ? [{ wch: 12 }] : []),
          ...(includeComments ? [{ wch: 12 }] : []),
        ]

        workbook.props = { title: "Facebook Posts" }
        XLSX.writeFile(workbook, `facebook-posts-${new Date().getTime()}.xlsx`)
      }
      script.onerror = () => {
        setError("Lỗi khi tải thư viện Excel")
      }
      document.body.appendChild(script)
    } catch (err) {
      console.error("[v0] Excel export error:", err)
      setError("Lỗi khi xuất file Excel")
    }
  }

  const exportToJSON = () => {
    const dataStr = JSON.stringify(posts, null, 2)
    const dataBlob = new Blob([dataStr], { type: "application/json" })
    const url = URL.createObjectURL(dataBlob)
    const link = document.createElement("a")
    link.href = url
    link.download = `facebook-posts-${new Date().getTime()}.json`
    link.click()
    URL.revokeObjectURL(url)
  }

  const exportToCSV = () => {
    const headers = ["Nhóm", "Tiêu đề", "Link", "Thời gian"]
    const rows = posts.map((p) => [
      p.groupUrl || "N/A",
      `"${p.text.replace(/"/g, '""')}"`,
      p.link,
      new Date(p.timestamp).toLocaleString("vi-VN"),
    ])

    if (includeLikes) {
      headers.push("Lượt thích")
      rows.forEach((row, index) => {
        row.push(posts[index].likes || 0)
      })
    }

    if (includeComments) {
      headers.push("Bình luận")
      rows.forEach((row, index) => {
        row.push(posts[index].comments || 0)
      })
    }

    const csv = [headers.join(","), ...rows.map((r) => r.join(","))].join("\n")
    const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8;" })
    const url = URL.createObjectURL(blob)
    const link = document.createElement("a")
    link.href = url
    link.download = `facebook-posts-${new Date().getTime()}.csv`
    link.click()
    URL.revokeObjectURL(url)
  }

  return (
    <main className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 p-4 md:p-8">
      <div className="max-w-7xl mx-auto">
        <div className="mb-8 flex items-start justify-between gap-4">
          <div>
            <h1 className="text-4xl font-bold text-white mb-2 text-balance">Facebook Group Posts Scraper</h1>
            <p className="text-slate-300 text-lg text-balance">
              Lấy danh sách bài viết mới nhất từ các nhóm Facebook bằng Apify
            </p>
          </div>
          <button
            onClick={() => setSettingsOpen(true)}
            className="p-3 bg-slate-700 hover:bg-slate-600 rounded-lg transition-colors"
            title="Cài đặt"
          >
            <Settings className="w-5 h-5 text-slate-300" />
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-1">
            <div className="space-y-6">
              <GroupManager groups={groups} setGroups={setGroups} loading={loading} />

              <Card className="border-slate-700 bg-slate-800/50 backdrop-blur">
                <CardHeader>
                  <CardTitle className="text-white">Cài đặt Scrape</CardTitle>
                  <CardDescription className="text-slate-400">Nhập số lượng bài viết</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-slate-200 mb-2">Số lượng bài viết/nhóm</label>
                    <Input
                      type="number"
                      min="1"
                      max="1000"
                      value={postCount}
                      onChange={(e) => setPostCount(Math.max(1, Number.parseInt(e.target.value) || 1))}
                      className="bg-slate-700 border-slate-600 text-white"
                      disabled={loading}
                    />
                    <p className="text-xs text-slate-400 mt-1">Tối đa 1000 bài viết</p>
                  </div>

                  <div className="space-y-2 pt-2 border-t border-slate-600">
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={includeLikes}
                        onChange={(e) => setIncludeLikes(e.target.checked)}
                        className="w-4 h-4 bg-slate-700 border-slate-600 rounded"
                        disabled={loading}
                      />
                      <span className="text-sm text-slate-300">Lấy số lượng lượt thích</span>
                    </label>
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={includeComments}
                        onChange={(e) => setIncludeComments(e.target.checked)}
                        className="w-4 h-4 bg-slate-700 border-slate-600 rounded"
                        disabled={loading}
                      />
                      <span className="text-sm text-slate-300">Lấy số lượng bình luận</span>
                    </label>
                  </div>

                  <Button
                    onClick={handleScrape}
                    disabled={loading || groups.filter((g) => g.selected).length === 0}
                    className="w-full bg-blue-600 hover:bg-blue-700 text-white"
                  >
                    {loading ? (
                      <>
                        <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                        Đang lấy dữ liệu...
                      </>
                    ) : (
                      `Bắt đầu Scrape (${groups.filter((g) => g.selected).length} nhóm)`
                    )}
                  </Button>

                  {scrapingStatus && (
                    <div className="p-3 bg-green-900/30 border border-green-700 rounded text-green-300 text-sm">
                      {scrapingStatus}
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>
          </div>

          <div className="lg:col-span-2">
            {error && (
              <Alert className="mb-6 border-red-700 bg-red-900/20">
                <AlertCircle className="h-4 w-4 text-red-500" />
                <AlertDescription className="text-red-300">{error}</AlertDescription>
              </Alert>
            )}

            {posts.length > 0 ? (
              <Card className="border-slate-700 bg-slate-800/50 backdrop-blur">
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <div>
                      <CardTitle className="text-white">Kết quả ({posts.length})</CardTitle>
                      <CardDescription className="text-slate-400">
                        Danh sách {posts.length} bài viết mới nhất
                      </CardDescription>
                    </div>
                    <div className="flex gap-2 flex-wrap">
                      <Button
                        onClick={exportToExcel}
                        variant="outline"
                        size="sm"
                        className="border-slate-600 text-slate-300 hover:bg-slate-700 bg-transparent"
                      >
                        <Download className="w-4 h-4 mr-1" />
                        Excel
                      </Button>
                      <Button
                        onClick={exportToJSON}
                        variant="outline"
                        size="sm"
                        className="border-slate-600 text-slate-300 hover:bg-slate-700 bg-transparent"
                      >
                        <Download className="w-4 h-4 mr-1" />
                        JSON
                      </Button>
                      <Button
                        onClick={exportToCSV}
                        variant="outline"
                        size="sm"
                        className="border-slate-600 text-slate-300 hover:bg-slate-700 bg-transparent"
                      >
                        <Download className="w-4 h-4 mr-1" />
                        CSV
                      </Button>
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  <PostsList posts={posts} includeLikes={includeLikes} includeComments={includeComments} />
                </CardContent>
              </Card>
            ) : (
              !loading && (
                <Card className="border-slate-700 bg-slate-800/50 backdrop-blur">
                  <CardContent className="pt-12 text-center">
                    <div className="text-slate-400">
                      <p className="text-lg mb-2">Chưa có dữ liệu</p>
                      <p className="text-sm">Chọn nhóm Facebook và nhấn "Bắt đầu Scrape" để lấy bài viết</p>
                    </div>
                  </CardContent>
                </Card>
              )
            )}
          </div>
        </div>

        <div className="mt-12 pt-8 border-t border-slate-700">
          <p className="text-slate-400 text-sm text-center">
            ⚠️ Cảnh báo: Vui lòng tuân thủ Điều khoản Dịch vụ của Facebook và Apify. Scrape dữ liệu Facebook có thể có
            các hạn chế pháp lý.
          </p>
        </div>
      </div>

      <SettingsModal isOpen={settingsOpen} onClose={() => setSettingsOpen(false)} />
    </main>
  )
}
