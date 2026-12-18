package com.routina.words

import android.content.Context
import org.json.JSONArray
import org.json.JSONObject
import java.io.File
import java.time.DayOfWeek
import java.time.LocalTime

/** 通知要用到的一個單字 */
data class NotifyWord(val front: String, val back: String, val deckId: String, val weak: Boolean = false)

/**
 * 通知規則與牌組單字的本機副本。
 *
 * 規則和單字都是網頁那邊透過 [MainActivity] 的 RoutinaNotify 橋交過來的：鬧鐘響的時候
 * App 不一定開著，讀不到 WebView 的 IndexedDB，所以把需要的東西存一份在這裡。
 *
 * 規則的 JSON 格式（網頁 src/features/notify/rules.ts 是同一份定義）：
 * { id, enabled, content: "random" | "today" | "weak"（沒有就是 random）,
 *   deckIds: [...], count, days: [1..7, 一=1], timing:
 *   { kind: "daily", time: "03:00" } | { kind: "interval", everyHours, fromHour, toHour } }
 */
class NotifyStore(context: Context) {

    private val rulesFile = File(context.filesDir, "notify_rules.json")
    private val decksFile = File(context.filesDir, "notify_decks.json")

    /** 原樣存網頁給的 JSON，網頁下次開設定頁時拿回去顯示 */
    fun rulesJson(): String = if (rulesFile.exists()) rulesFile.readText() else "[]"

    fun saveRulesJson(json: String) = rulesFile.writeText(json)

    fun rules(): List<NotifyRule> {
        val array = runCatching { JSONArray(rulesJson()) }.getOrNull() ?: return emptyList()
        // 單一條格式不對就跳過那一條，不要讓整份規則失效
        return (0 until array.length()).mapNotNull { runCatching { parseRule(array.getJSONObject(it)) }.getOrNull() }
    }

    fun rule(id: String): NotifyRule? = rules().firstOrNull { it.id == id }

    /** 格式：{ deckId: { name, cards: [[front, back, 常錯 0|1], ...] } }；舊資料沒有第三格，當 0 */
    fun saveDecksJson(json: String) = decksFile.writeText(json)

    fun deckName(deckId: String): String? = decks()?.optJSONObject(deckId)?.optString("name")

    fun words(deckIds: List<String>): List<NotifyWord> {
        val decks = decks() ?: return emptyList()
        return deckIds.flatMap { deckId ->
            val cards = decks.optJSONObject(deckId)?.optJSONArray("cards") ?: return@flatMap emptyList()
            (0 until cards.length()).mapNotNull { i ->
                val card = cards.optJSONArray(i) ?: return@mapNotNull null
                NotifyWord(card.optString(0), card.optString(1), deckId, weak = card.optInt(2, 0) == 1)
            }
        }
    }

    private fun decks(): JSONObject? =
        if (decksFile.exists()) runCatching { JSONObject(decksFile.readText()) }.getOrNull() else null

    private fun parseRule(o: JSONObject): NotifyRule {
        val t = o.getJSONObject("timing")
        val timing = when (t.getString("kind")) {
            "daily" -> NotifyTiming.Daily(LocalTime.parse(t.getString("time")))
            "interval" -> NotifyTiming.Interval(t.getInt("everyHours"), t.getInt("fromHour"), t.getInt("toHour"))
            else -> error("unknown timing ${t.getString("kind")}")
        }
        val deckIds = o.getJSONArray("deckIds").let { a -> (0 until a.length()).map { a.getString(it) } }
        val days = o.getJSONArray("days").let { a -> (0 until a.length()).map { DayOfWeek.of(a.getInt(it)) }.toSet() }
        return NotifyRule(
            id = o.getString("id"),
            enabled = o.optBoolean("enabled", true),
            deckIds = deckIds,
            count = o.getInt("count").coerceIn(1, MAX_WORDS),
            days = days,
            timing = timing,
            content = when (o.optString("content", "random")) {
                "today" -> NotifyContent.TODAY
                "weak" -> NotifyContent.WEAK
                else -> NotifyContent.RANDOM
            },
        )
    }

    companion object {
        const val MAX_WORDS = 10
    }
}
