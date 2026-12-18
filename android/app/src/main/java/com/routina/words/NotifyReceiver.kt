package com.routina.words

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.net.Uri
import java.time.LocalTime

/**
 * 鬧鐘響了就發一則單字通知並排下一次；開機、App 更新、改時間或時區後把所有規則重排。
 * 重開機會清掉所有鬧鐘，App 更新也會，所以這幾個時機都要重排。
 */
class NotifyReceiver : BroadcastReceiver() {

    override fun onReceive(context: Context, intent: Intent) {
        if (intent.action == ACTION_FIRE) {
            val ruleId = intent.data?.lastPathSegment ?: return
            val rule = NotifyStore(context).rule(ruleId) ?: return
            // 先排下一次：就算這次發通知出錯，之後的鬧鐘也不會斷
            runCatching { NotifyScheduler.schedule(context, rule) }
            if (rule.enabled) runCatching { WordNotifications.post(context, rule) }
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
     * 依規則選的內容挑字發一則通知。通知 id 固定跟著規則，
     * 所以同一條規則的新通知會直接取代上一則，不會越堆越多。
     */
    fun post(context: Context, rule: NotifyRule): Result {
        val manager = context.getSystemService(NotificationManager::class.java)
        if (!manager.areNotificationsEnabled()) return Result.BLOCKED

        val store = NotifyStore(context)
        val deckNames = rule.deckIds.mapNotNull { store.deckName(it) }.joinToString("、")
        val words: List<NotifyWord>
        val title: String
        if (rule.content == NotifyContent.TODAY) {
            words = todayWords(context, rule)
            title = "每日單字"
        } else {
            val all = store.words(rule.deckIds)
            val weak = if (rule.content == NotifyContent.WEAK) all.filter { it.weak } else emptyList()
            // 沒有常錯的字就整則當成隨機，連標題也是
            words = weak.ifEmpty { all }.shuffled().take(rule.count)
            title = listOf(if (weak.isEmpty()) "單字時間" else "再看一次", deckNames)
                .filter { it.isNotEmpty() }.joinToString(" · ")
        }
        if (words.isEmpty()) return Result.NO_WORDS

        manager.createNotificationChannel(
            NotificationChannel(CHANNEL_ID, "單字通知", NotificationManager.IMPORTANCE_DEFAULT)
        )

        val style = Notification.InboxStyle()
        for (word in words) style.addLine("${word.front}　${word.back}")

        val notification = Notification.Builder(context, CHANNEL_ID)
            .setSmallIcon(R.drawable.ic_notify_book)
            .setContentTitle(title)
            // 收合時只有一行，放精簡版（單字＋中文）；展開後是逐行的完整清單
            .setContentText(words.joinToString("、") { "${headword(it.front)} ${it.back}" })
            .setStyle(style)
            // 每日單字來自內建字庫，那副牌組可能被使用者刪了，所以開首頁
            .setContentIntent(open(context, if (rule.content == NotifyContent.TODAY) "" else "vocab/${words.first().deckId}"))
            .setAutoCancel(true)
            .build()
        manager.notify(rule.id.hashCode(), notification)
        return Result.POSTED
    }

    private fun todayWords(context: Context, rule: NotifyRule): List<NotifyWord> {
        // 預設單字庫讀不到就當沒有字
        val all = runCatching { DailyWords.today(context) }.getOrDefault(emptyList())
        if (all.isEmpty()) return emptyList()
        val offset = NotifySchedule.todayOffset(rule.timing, LocalTime.now().hour, rule.count, all.size)
        return (0 until minOf(rule.count, all.size)).map {
            val word = all[(offset + it) % all.size]
            NotifyWord(word.front, word.back, word.deckId)
        }
    }

    /** 收合那一行空間很小，拿掉「 (n.)」這類詞性 */
    private fun headword(front: String) = front.substringBefore(" (")

    private fun open(context: Context, path: String): PendingIntent {
        val intent = Intent(context, MainActivity::class.java)
            .putExtra(MainActivity.EXTRA_PATH, path)
            .setData(Uri.parse("routina-words://open/$path"))
            .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_SINGLE_TOP)
        return PendingIntent.getActivity(
            context, 0, intent, PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        )
    }
}
