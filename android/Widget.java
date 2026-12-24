package com.staymntl.daily;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.util.Base64;
import android.widget.RemoteViews;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.nio.charset.StandardCharsets;
import org.json.JSONArray;
import org.json.JSONObject;

/** The creature on the home screen, with five faces to tap. The app sends a week of pictures and lines at a time. */
public class Widget extends AppWidgetProvider {
    private static final int[] FACES = {R.id.f0, R.id.f1, R.id.f2, R.id.f3, R.id.f4};

    @Override public void onUpdate(Context c, AppWidgetManager m, int[] ids) { draw(c); }

    static synchronized void keep(Context c, String json) {
        File f = new File(c.getFilesDir(), "widget.json"), n = new File(c.getFilesDir(), "widget.new");
        try (FileOutputStream o = new FileOutputStream(n)) { o.write(json.getBytes(StandardCharsets.UTF_8)); } catch (Exception e) { return; }
        n.renameTo(f);
        draw(c);
    }

    private static JSONObject read(Context c) {
        File f = new File(c.getFilesDir(), "widget.json");
        try (FileInputStream in = new FileInputStream(f)) {
            byte[] b = new byte[(int) f.length()];
            int at = 0;
            for (int n; at < b.length && (n = in.read(b, at, b.length - at)) > 0; ) at += n;
            return new JSONObject(new String(b, 0, at, StandardCharsets.UTF_8));
        } catch (Exception e) { return null; }
    }

    private static PendingIntent open(Context c, int id, String go) {
        Intent i = new Intent(c, Main.class).setAction("widget." + go).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        if (!go.isEmpty()) i.putExtra("go", go);
        return PendingIntent.getActivity(c, id, i, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }

    static void draw(Context c) {
        RemoteViews v = new RemoteViews(c.getPackageName(), R.layout.widget);
        JSONObject d = read(c);
        int mood = -1;
        if (d != null) try {
            JSONArray days = d.getJSONArray("days");
            JSONObject now = days.getJSONObject(0);
            for (int i = 1; i < days.length(); i++) if (days.getJSONObject(i).getLong("at") <= System.currentTimeMillis()) now = days.getJSONObject(i);
            v.setTextViewText(R.id.line, now.getString("line"));
            mood = now.getInt("m");
            byte[] b = Base64.decode(d.getJSONArray("pics").getString(now.getInt("pic")), Base64.DEFAULT);
            Bitmap p = BitmapFactory.decodeByteArray(b, 0, b.length);
            if (p != null) v.setImageViewBitmap(R.id.pic, p);
        } catch (Exception ignored) { }
        for (int i = 0; i < 5; i++) {
            v.setInt(FACES[i], "setImageAlpha", mood < 0 || mood == i ? 255 : 96);
            v.setOnClickPendingIntent(FACES[i], open(c, 20 + i, "mood" + i));
        }
        v.setOnClickPendingIntent(R.id.root, open(c, 30, ""));
        AppWidgetManager.getInstance(c).updateAppWidget(new ComponentName(c, Widget.class), v);
    }
}
