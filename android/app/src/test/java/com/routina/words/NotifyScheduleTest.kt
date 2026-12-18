package com.routina.words

import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Test
import java.time.DayOfWeek
import java.time.LocalDateTime
import java.time.LocalTime

class NotifyScheduleTest {

    private val everyDay = DayOfWeek.entries.toSet()

    private fun rule(timing: NotifyTiming, days: Set<DayOfWeek> = everyDay) =
        NotifyRule("r", enabled = true, deckIds = listOf("d"), count = 1, days = days, timing = timing)

    // 2026-11-02 是星期一
    private fun at(day: Int, hour: Int, minute: Int = 0) = LocalDateTime.of(2026, 11, day, hour, minute)

    @Test
    fun dailyFiresLaterTodayWhenTheTimeIsStillAhead() {
        val r = rule(NotifyTiming.Daily(LocalTime.of(3, 0)))
        assertEquals(at(2, 3), NotifySchedule.nextFire(r, at(2, 1)))
    }

    @Test
    fun dailyMovesToTomorrowOnceTheTimeHasPassed() {
        val r = rule(NotifyTiming.Daily(LocalTime.of(3, 0)))
        assertEquals(at(3, 3), NotifySchedule.nextFire(r, at(2, 3)))
    }

    @Test
    fun dailySkipsDaysThatAreNotSelected() {
        val r = rule(NotifyTiming.Daily(LocalTime.of(8, 30)), days = setOf(DayOfWeek.FRIDAY))
        assertEquals(at(6, 8, 30), NotifySchedule.nextFire(r, at(2, 9)))
    }

    @Test
    fun hourlyFiresOnTheNextFullHour() {
        val r = rule(NotifyTiming.Interval(everyHours = 1, fromHour = 0, toHour = 23))
        assertEquals(at(2, 15), NotifySchedule.nextFire(r, at(2, 14, 20)))
    }

    @Test
    fun intervalStepsFromTheStartHour() {
        // 8、11、14、17、20 點
        val r = rule(NotifyTiming.Interval(everyHours = 3, fromHour = 8, toHour = 21))
        assertEquals(at(2, 11), NotifySchedule.nextFire(r, at(2, 9)))
        assertEquals(at(2, 20), NotifySchedule.nextFire(r, at(2, 17)))
    }

    @Test
    fun intervalWrapsToTheNextDaysStartAfterTheWindowCloses() {
        val r = rule(NotifyTiming.Interval(everyHours = 1, fromHour = 8, toHour = 22))
        assertEquals(at(3, 8), NotifySchedule.nextFire(r, at(2, 22)))
    }

    @Test
    fun noSelectedDaysMeansNeverFires() {
        val r = rule(NotifyTiming.Daily(LocalTime.of(3, 0)), days = emptySet())
        assertNull(NotifySchedule.nextFire(r, at(2, 1)))
    }

    @Test
    fun todayOffsetStaysAtTheStartForADailyRule() {
        assertEquals(0, NotifySchedule.todayOffset(NotifyTiming.Daily(LocalTime.of(8, 0)), hour = 20, count = 2, size = 10))
    }

    @Test
    fun todayOffsetMovesOnWithEachFiringAndWrapsAround() {
        val every2 = NotifyTiming.Interval(everyHours = 2, fromHour = 8, toHour = 22)
        assertEquals(0, NotifySchedule.todayOffset(every2, hour = 8, count = 3, size = 10))
        assertEquals(3, NotifySchedule.todayOffset(every2, hour = 10, count = 3, size = 10))
        // 第 5 次：12 個字過去了，繞回第 2 個
        assertEquals(2, NotifySchedule.todayOffset(every2, hour = 16, count = 3, size = 10))
        // 試發可能在時間窗之前，當成第一次
        assertEquals(0, NotifySchedule.todayOffset(every2, hour = 3, count = 3, size = 10))
        assertEquals(0, NotifySchedule.todayOffset(every2, hour = 10, count = 3, size = 0))
    }
}
