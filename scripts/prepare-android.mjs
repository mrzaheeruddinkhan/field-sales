// Adds permissions, version, signing and icons to the generated Android project.
import {readFileSync as R,writeFileSync as W,cpSync,existsSync,rmSync} from 'node:fs';
const need=(s,a,b)=>{if(!s.includes(a))throw new Error('Android template changed; not found: '+a);return s.replace(a,b)};
let p='android/app/src/main/AndroidManifest.xml',m=R(p,'utf8');
if(!m.includes('ACCESS_FINE_LOCATION'))m=need(m,'</manifest>',`    <uses-permission android:name="android.permission.ACCESS_COARSE_LOCATION" />
    <uses-permission android:name="android.permission.ACCESS_FINE_LOCATION" />
    <uses-feature android:name="android.hardware.location.gps" android:required="false" />
    <uses-feature android:name="android.hardware.camera" android:required="false" />
</manifest>`);
m=m.replace('android:allowBackup="true"','android:allowBackup="false"');W(p,m);
p='android/app/build.gradle';let g=R(p,'utf8');
g=g.replace(/versionCode \d+/,'versionCode Integer.parseInt(System.getenv("GITHUB_RUN_NUMBER") ?: "1")').replace(/versionName "[^"]*"/,'versionName "1.0." + (System.getenv("GITHUB_RUN_NUMBER") ?: "0")');
if(!g.includes('signingConfigs'))g=need(g,'    buildTypes {\n        release {',`    signingConfigs {
        release {
            if (System.getenv("KEYSTORE_FILE")) {
                storeFile file(System.getenv("KEYSTORE_FILE"))
                storePassword System.getenv("KEYSTORE_PASSWORD")
                keyAlias "fieldsales"
                keyPassword System.getenv("KEYSTORE_PASSWORD")
            }
        }
    }
    buildTypes {
        release {
            if (System.getenv("KEYSTORE_FILE")) { signingConfig signingConfigs.release }`);W(p,g);
for(const d of ['mdpi','hdpi','xhdpi','xxhdpi','xxxhdpi'])for(const n of ['ic_launcher','ic_launcher_round','ic_launcher_foreground'])cpSync(`icons/${d}/${n}.png`,`android/app/src/main/res/mipmap-${d}/${n}.png`);
W('android/app/src/main/res/values/ic_launcher_background.xml','<?xml version="1.0" encoding="utf-8"?>\n<resources>\n    <color name="ic_launcher_background">#4FB3E8</color>\n</resources>\n');
console.log('Android project ready');
