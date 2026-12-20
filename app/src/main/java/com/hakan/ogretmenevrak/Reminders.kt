package com.hakan.ogretmenevrak

import android.app.AlarmManager
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.os.Build
import org.json.JSONArray

object Reminders {
    private const val PREFS = "hatirlatmalar"
    private const val KEY_LIST = "liste"
    private const val KEY_IDS = "planli"
    const val CHANNEL = "evrak_takvimi"

    fun save(ctx: Context, json: String) {
        ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE).edit().putString(KEY_LIST, json).apply()
    }

    private fun pending(ctx: Context, id: Int, title: String, text: String): PendingIntent {
        val intent = Intent(ctx, ReminderReceiver::class.java).apply {
            putExtra("id", id)
            putExtra("title", title)
            putExtra("text", text)
        }
        return PendingIntent.getBroadcast(
            ctx, id, intent,
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        )
    }

    fun scheduleAll(ctx: Context) {
        val prefs = ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
        val am = ctx.getSystemService(Context.ALARM_SERVICE) as AlarmManager

        // Öncekileri iptal et
        val old = prefs.getString(KEY_IDS, "") ?: ""
        old.split(",").filter { it.isNotBlank() }.forEach { s ->
            s.toIntOrNull()?.let { am.cancel(pending(ctx, it, "", "")) }
        }

        val arr = try {
            JSONArray(prefs.getString(KEY_LIST, "[]") ?: "[]")
        } catch (e: Exception) {
            JSONArray()
        }
        val now = System.currentTimeMillis()
        val ids = mutableListOf<String>()
        for (i in 0 until arr.length()) {
            val o = arr.optJSONObject(i) ?: continue
            val at = o.optLong("at", 0L)
            if (at <= now) continue
            val id = o.optInt("id", i + 1)
            val pi = pending(ctx, id, o.optString("title"), o.optString("text"))
            am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, pi)
            ids.add(id.toString())
        }
        prefs.edit().putString(KEY_IDS, ids.joinToString(",")).apply()
    }

    fun ensureChannel(ctx: Context) {
        if (Build.VERSION.SDK_INT >= 26) {
            val nm = ctx.getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
            if (nm.getNotificationChannel(CHANNEL) == null) {
                nm.createNotificationChannel(
                    NotificationChannel(CHANNEL, "Evrak takvimi", NotificationManager.IMPORTANCE_DEFAULT)
                )
            }
        }
    }
}

class BootReceiver : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent) {
        if (intent.action == Intent.ACTION_BOOT_COMPLETED) {
            Reminders.scheduleAll(context)
        }
    }
}
