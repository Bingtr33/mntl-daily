package com.staymntl.daily;

import android.content.ContentProvider;
import android.content.ContentValues;
import android.database.Cursor;
import android.database.MatrixCursor;
import android.net.Uri;
import android.os.ParcelFileDescriptor;
import android.provider.OpenableColumns;
import java.io.File;
import java.io.FileNotFoundException;

/** Hands one picture to the app you picked in the share menu, and nothing else. */
public class Shared extends ContentProvider {
    private File file(Uri u) { String n = u.getLastPathSegment(); return n == null || n.contains("/") || n.startsWith(".") ? null : new File(new File(getContext().getCacheDir(), "shared"), n); }
    @Override public boolean onCreate() { return true; }
    @Override public String getType(Uri u) { String s = String.valueOf(u); return s.endsWith(".png") ? "image/png" : s.endsWith(".json") ? "application/json" : "text/plain"; }
    @Override public ParcelFileDescriptor openFile(Uri u, String mode) throws FileNotFoundException { File f = file(u); if (f == null) throw new FileNotFoundException(); return ParcelFileDescriptor.open(f, ParcelFileDescriptor.MODE_READ_ONLY); }
    @Override
    public Cursor query(Uri u, String[] cols, String s, String[] a, String o) {
        File f = file(u);
        String[] want = cols == null ? new String[]{OpenableColumns.DISPLAY_NAME, OpenableColumns.SIZE} : cols;
        MatrixCursor m = new MatrixCursor(want);
        Object[] row = new Object[want.length];
        for (int i = 0; i < want.length; i++) row[i] = f == null ? null : want[i].equals(OpenableColumns.DISPLAY_NAME) ? f.getName() : want[i].equals(OpenableColumns.SIZE) ? (Object) f.length() : null;
        m.addRow(row);
        return m;
    }
    @Override public Uri insert(Uri u, ContentValues v) { return null; }
    @Override public int delete(Uri u, String s, String[] a) { return 0; }
    @Override public int update(Uri u, ContentValues v, String s, String[] a) { return 0; }
}
