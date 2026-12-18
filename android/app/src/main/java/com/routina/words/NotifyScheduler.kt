package com.routina.words

import android.app.AlarmManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.os.Build
import java.time.LocalDateTime
import java.time.ZoneId

/**
 * 替每條啟用中的規則排「下一次」的鬧鐘；鬧鐘響了、發完通知後再排下一次。
 *
 * 用精準鬧鐘：一般鬧鐘會被系統延後好幾個小時（小工具午夜換字時實測過），「每天 03:00」
 * 就會在早上才響。權限用 USE_EXACT_ALARM，安裝時就給、不用使用者去設定裡開；
 * 萬一拿不到（例如 Android 12 被關掉），退回十分鐘內的時間窗。
 */
object NotifyScheduler {

    private const val FALLBACK_WINDOW_MS = 10 * 60 * 1000L

    fun rescheduleAll(context: Context) {
        for (rule in NotifyStore(context).rules()) schedule(context, rule)
    }

    /** 規則被刪掉時，它排好的鬧鐘也要拿掉 */
    fun cancel(context: Context, ruleId: String) {
        context.getSystemService(AlarmManager::class.java).cancel(fireIntent(context, ruleId))
    }

    fun schedule(context: Context, rule: NotifyRule) {
        val alarms = context.getSystemService(AlarmManager::class.java)
        val intent = fireIntent(context, rule.id)
        alarms.cancel(intent)
        if (!rule.enabled) return
        // 每日單字不看牌組，其他兩種沒選牌組就沒東西可發
        if (rule.content != NotifyContent.TODAY && rule.deckIds.isEmpty()) return
        val next = NotifySchedule.nextFire(rule, LocalDateTime.now()) ?: return
        val at = next.atZone(ZoneId.systemDefault()).toInstant().toEpochMilli()

        val exactAllowed = Build.VERSION.SDK_INT < Build.VERSION_CODES.S || alarms.canScheduleExactAlarms()
        if (exactAllowed) {
            alarms.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, intent)
        } else {
            alarms.setWindow(AlarmManager.RTC_WAKEUP, at, FALLBACK_WINDOW_MS, intent)
        }
    }

    private fun fireIntent(context: Context, ruleId: String): PendingIntent {
        val intent = Intent(context, NotifyReceiver::class.java)
            .setAction(NotifyReceiver.ACTION_FIRE)
            // 每條規則一個 PendingIntent：只差在 extra 的會被系統當成同一個
            .setData(Uri.parse("routina-words://notify/${Uri.encode(ruleId)}"))
        return PendingIntent.getBroadcast(
            context, 0, intent, PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        )
    }
}
