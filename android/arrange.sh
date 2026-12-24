#!/bin/sh
# Lays the files out the way Android expects, in ./build-app. Run from the android folder.
set -e
B=build-app; rm -rf $B; M=$B/src/main; J=$M/java/com/staymntl/daily; R=$M/res
mkdir -p $R/layout $R/drawable $J $M/assets/web $R/values $R/values-night $R/xml $R/drawable-nodpi $R/mipmap-anydpi-v26
cp build.gradle settings.gradle $B; cp AndroidManifest.xml $M; cp Main.java Remind.java Shared.java Widget.java $J
cp ../index.html ../app.css ../native.js ../content.js ../dot3d.js ../dot.js ../play.js ../ai.js ../pet.js ../world.js ../app.js ../sw.js ../manifest.webmanifest ../fit-*.webp ../fit-edges.bin ../*.woff2 ../*.png $M/assets/web
cp ../icon-maskable.png $R/drawable-nodpi/icon_full.png; cp ../badge.png $R/drawable-nodpi/ic_note.png
cp face?.xml sc_*.xml widget_bg.xml $R/drawable; cp widget_pic.png $R/drawable-nodpi; cp widget.xml $R/layout; cp widget_info.xml shortcuts.xml $R/xml; cp strings.xml $R/values
wcol() { printf '<?xml version="1.0" encoding="utf-8"?>\n<resources><color name="w_bg">%s</color><color name="w_ink">%s</color></resources>\n' $2 $3 > $R/$1/widget_colors.xml; }
wcol values '#FAF7F1' '#0E0E0D'; wcol values-night '#1B1A18' '#EDE8DF'
style() { cat > $R/$1/style.xml <<X
<?xml version="1.0" encoding="utf-8"?>
<resources>
    <color name="bg">$2</color>
    <style name="App" parent="$3">
        <item name="android:windowBackground">@color/bg</item>
        <item name="android:statusBarColor">@color/bg</item>
        <item name="android:navigationBarColor">@color/bg</item>
        <item name="android:windowLightStatusBar">$4</item>
        <item name="android:colorAccent">#FF5A1F</item>
    </style>
</resources>
X
}
style values '#EDE8DF' '@android:style/Theme.Material.Light.NoActionBar' true
style values-night '#0E0E0D' '@android:style/Theme.Material.NoActionBar' false
cat > $R/xml/no_cloud.xml <<X
<?xml version="1.0" encoding="utf-8"?>
<data-extraction-rules>
    <cloud-backup><exclude domain="root" /><exclude domain="file" /><exclude domain="database" /><exclude domain="sharedpref" /><exclude domain="external" /></cloud-backup>
</data-extraction-rules>
X
cat > $R/mipmap-anydpi-v26/ic_launcher.xml <<X
<?xml version="1.0" encoding="utf-8"?>
<adaptive-icon xmlns:android="http://schemas.android.com/apk/android">
    <background android:drawable="@android:color/black" />
    <foreground><inset android:drawable="@drawable/icon_full" android:inset="16.6%" /></foreground>
</adaptive-icon>
X
sed -i 's#@android:color/black#@color/ink#' $R/mipmap-anydpi-v26/ic_launcher.xml
printf '<?xml version="1.0" encoding="utf-8"?>\n<resources><color name="ink">#0E0E0D</color></resources>\n' > $R/values/ink.xml
