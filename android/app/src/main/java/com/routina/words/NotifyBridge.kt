package com.routina.words

import android.app.NotificationManager
import android.content.Context
import android.webkit.JavascriptInterface
import org.json.JSONArray

/**
 * 網頁設定頁和原生通知之間的橋，網頁端是 window.RoutinaNotify（src/features/notify/bridge.ts）。
 *
 * 規則由網頁編輯、存在這裡；鬧鐘響的時候網頁不一定開著，所以規則和要抽的單字都要在原生這邊有一份。
 * 所有方法都只收發字串，WebView 的 JavascriptInterface 只能可靠地傳基本型別。
 */
class NotifyBridge(
    private val context: Context,
    private val requestPermission: () -> Unit,
) {
    private val store = NotifyStore(context)

    @JavascriptInterface
    fun getRules(): String = store.rulesJson()

    /** 回 "ok"，或 "invalid"（不是 JSON 陣列，什麼都不改） */
    @JavascriptInterface
    fun setRules(json: String): String {
        val newIds = runCatching {
            val array = JSONArray(json)
            (0 until array.length()).map { array.getJSONObject(it).getString("id") }.toSet()
        }.getOrElse { return "invalid" }

        // 被刪掉的規則已經排好的鬧鐘要拿掉，不然還會響
        for (old in store.rules()) {
            if (old.id !in newIds) NotifyScheduler.cancel(context, old.id)
        }
        store.saveRulesJson(json)
        NotifyScheduler.rescheduleAll(context)
        return "ok"
    }

    /** 規則用到的牌組單字，格式見 [NotifyStore.saveDecksJson] */
    @JavascriptInterface
    fun syncDecks(json: String): String {
        store.saveDecksJson(json)
        return "ok"
    }

    /** "granted" 或 "denied"（沒給權限，或使用者在系統設定把通知關了） */
    @JavascriptInterface
    fun permission(): String {
        val enabled = context.getSystemService(NotificationManager::class.java).areNotificationsEnabled()
        return if (enabled) "granted" else "denied"
    }

    @JavascriptInterface
    fun requestPermission() = requestPermission.invoke()

    /** 立刻用這條規則發一則，讓使用者確認看起來的樣子。回 posted / no_words / blocked / missing */
    @JavascriptInterface
    fun sendTest(ruleId: String): String {
        val rule = store.rule(ruleId) ?: return "missing"
        return WordNotifications.post(context, rule).name.lowercase()
    }
}
