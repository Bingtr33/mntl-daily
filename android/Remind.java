package com.staymntl.daily;

import android.app.AlarmManager;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import java.util.Calendar;
import org.json.JSONArray;
import org.json.JSONObject;

/** The morning and evening reminders. They work with the app closed and after a restart. */
public class Remind extends BroadcastReceiver {
    @Override
    public void onReceive(Context c, Intent i) {
        String k = i.getStringExtra("k");
        if ("am".equals(k) || "pm".equals(k)) fire(c, k);
        plan(c);
    }

    static void channel(Context c) {
        NotificationChannel n = new NotificationChannel("remind", "Reminders", NotificationManager.IMPORTANCE_DEFAULT);
        n.setDescription("Your morning and evening reminders");
        c.getSystemService(NotificationManager.class).createNotificationChannel(n);
    }

    static void keep(Context c, String json) { c.getSharedPreferences("app", 0).edit().putString("rem", json).commit(); plan(c); }

    private static JSONObject rem(Context c) { try { return new JSONObject(c.getSharedPreferences("app", 0).getString("rem", "{}")); } catch (Exception e) { return new JSONObject(); } }

    static void plan(Context c) {
        JSONObject r = rem(c);
        AlarmManager a = c.getSystemService(AlarmManager.class);
        for (String k : new String[]{"am", "pm"}) {
            PendingIntent p = PendingIntent.getBroadcast(c, k.equals("am") ? 1 : 2, new Intent(c, Remind.class).putExtra("k", k), PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
            a.cancel(p);
            if (!r.optBoolean(k + "On")) continue;
            try {
                String[] t = r.getString(k).split(":");
                Calendar d = Calendar.getInstance();
                d.set(Calendar.HOUR_OF_DAY, Integer.parseInt(t[0]));
                d.set(Calendar.MINUTE, Integer.parseInt(t[1]));
                d.set(Calendar.SECOND, 0);
                if (d.getTimeInMillis() <= System.currentTimeMillis() + 5000) d.add(Calendar.DAY_OF_YEAR, 1);
                a.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, d.getTimeInMillis(), p);
            } catch (Exception ignored) { }
        }
    }

    /** No nudge if they've already been in today. */
    private static void fire(Context c, String k) {
        JSONObject r = rem(c);
        if (!r.optBoolean(k + "On") || today(r.optLong(k.equals("am") ? "active" : "wrote"))) return;
        JSONArray l = r.optJSONArray(k + "_");
        if (l == null || l.length() == 0) return;
        show(c, k.equals("am") ? 1 : 2, "MNTL. Daily", l.optString((int) (System.currentTimeMillis() / 86400000L % l.length())), k.equals("am") ? "move" : "reflect");
    }

    private static boolean today(long ms) {
        Calendar a = Calendar.getInstance(), b = Calendar.getInstance();
        b.setTimeInMillis(ms);
        return a.get(Calendar.YEAR) == b.get(Calendar.YEAR) && a.get(Calendar.DAY_OF_YEAR) == b.get(Calendar.DAY_OF_YEAR);
    }

    static void show(Context c, int id, String title, String body, String go) {
        channel(c);
        PendingIntent p = PendingIntent.getActivity(c, id, new Intent(c, Main.class).putExtra("go", go).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK), PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        c.getSystemService(NotificationManager.class).notify(id, new Notification.Builder(c, "remind").setSmallIcon(R.drawable.ic_note).setColor(0xFFFF5A1F)
                .setContentTitle(title).setContentText(body).setStyle(new Notification.BigTextStyle().bigText(body)).setContentIntent(p).setAutoCancel(true).build());
    }
}
