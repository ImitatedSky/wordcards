package com.routina.words

import java.time.DayOfWeek
import java.time.LocalDateTime
import java.time.LocalTime

/** 什麼時候發。兩種都可以再用 [NotifyRule.days] 限定星期幾 */
sealed interface NotifyTiming {
    /** 每天固定時間，例 03:00 */
    data class Daily(val time: LocalTime) : NotifyTiming

    /** 每 [everyHours] 小時一次，整點發，只在 [fromHour]～[toHour]（含）之間 */
    data class Interval(val everyHours: Int, val fromHour: Int, val toHour: Int) : NotifyTiming
}

/** 一條通知規則：什麼時候、從哪些牌組、抽幾個字 */
data class NotifyRule(
    val id: String,
    val enabled: Boolean,
    val deckIds: List<String>,
    val count: Int,
    val days: Set<DayOfWeek>,
    val timing: NotifyTiming,
)

object NotifySchedule {

    /** [after] 之後（不含）下一次該發的時間；沒有任何一天符合時回 null */
    fun nextFire(rule: NotifyRule, after: LocalDateTime): LocalDateTime? {
        // 往後看八天就一定會碰到每一個星期幾
        for (offset in 0L..7L) {
            val date = after.toLocalDate().plusDays(offset)
            if (date.dayOfWeek !in rule.days) continue
            val next = timesOfDay(rule.timing)
                .map { date.atTime(it) }
                .firstOrNull { it.isAfter(after) }
            if (next != null) return next
        }
        return null
    }

    private fun timesOfDay(timing: NotifyTiming): List<LocalTime> = when (timing) {
        is NotifyTiming.Daily -> listOf(timing.time)
        is NotifyTiming.Interval -> {
            val step = timing.everyHours.coerceIn(1, 24)
            (timing.fromHour..timing.toHour.coerceAtMost(23) step step).map { LocalTime.of(it, 0) }
        }
    }
}
