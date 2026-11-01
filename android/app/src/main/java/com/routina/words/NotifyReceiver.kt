package com.routina.words

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.net.Uri

/**
 * 鬧鐘響了就發一則單字通知並排下一次；開機、App 更新、改時間或時區後把所有規則重排。
 * 重開機會清掉所有鬧鐘，App 更新也會，所以這幾個時機都要重排。
 */
class NotifyReceiver : BroadcastReceiver() {

    override fun onReceive(context: Context, intent: Intent) {
        if (intent.action == ACTION_FIRE) {
            val ruleId = intent.data?.lastPathSegment ?: return
            val rule = NotifyStore(context).rule(ruleId) ?: return
            if (rule.enabled) WordNotifications.post(context, rule)
            NotifyScheduler.schedule(context, rule)
            return
        }
        NotifyScheduler.rescheduleAll(context)
    }

    companion object {
        const val ACTION_FIRE = "com.routina.words.notify.FIRE"
    }
}

object WordNotifications {

    private const val CHANNEL_ID = "word_reminders"

    enum class Result { POSTED, NO_WORDS, BLOCKED }

    /**
     * 從規則的牌組隨機抽字發一則通知。通知 id 固定跟著規則，
     * 所以同一條規則的新通知會直接取代上一則，不會越堆越多。
     */
    fun post(context: Context, rule: NotifyRule): Result {
        val manager = context.getSystemService(NotificationManager::class.java)
        if (!manager.areNotificationsEnabled()) return Result.BLOCKED

        val store = NotifyStore(context)
        val words = store.words(rule.deckIds).shuffled().take(rule.count)
        if (words.isEmpty()) return Result.NO_WORDS

        manager.createNotificationChannel(
            NotificationChannel(CHANNEL_ID, "單字通知", NotificationManager.IMPORTANCE_DEFAULT)
        )

        val deckNames = rule.deckIds.mapNotNull { store.deckName(it) }.joinToString("、")
        val style = Notification.InboxStyle()
        for (word in words) style.addLine("${word.front}　${word.back}")

        val notification = Notification.Builder(context, CHANNEL_ID)
            .setSmallIcon(R.drawable.ic_notify_book)
            .setContentTitle(if (deckNames.isEmpty()) "單字時間" else "單字時間 · $deckNames")
            // 收合時只有一行，放精簡版（單字＋中文）；展開後是逐行的完整清單
            .setContentText(words.joinToString("、") { "${headword(it.front)} ${it.back}" })
            .setStyle(style)
            .setContentIntent(openDeck(context, words.first().deckId))
            .setAutoCancel(true)
            .build()
        manager.notify(rule.id.hashCode(), notification)
        return Result.POSTED
    }

    /** 收合那一行空間很小，拿掉「 (n.)」這類詞性 */
    private fun headword(front: String) = front.substringBefore(" (")

    private fun openDeck(context: Context, deckId: String): PendingIntent {
        val path = "vocab/$deckId"
        val intent = Intent(context, MainActivity::class.java)
            .putExtra(MainActivity.EXTRA_PATH, path)
            .setData(Uri.parse("routina-words://open/$path"))
            .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_SINGLE_TOP)
        return PendingIntent.getActivity(
            context, 0, intent, PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        )
    }
}
