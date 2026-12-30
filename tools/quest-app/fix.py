import re,sys
p='app/src/main/AndroidManifest.xml'; s=open(p).read()
def r(a,b):
    global s
    assert s.count(a)==1,(a,s.count(a)); s=s.replace(a,b)
r('package="com.shedsports.app">','package="com.shedsports.app"\n    android:installLocation="auto">')
s,n=re.subn(r'(android:name="android.hardware.vr.headtracking"\s+android:required=)"false"',r'\1"true"',s); assert n==1
r('<activity android:name="LauncherActivity"','<meta-data android:name="com.oculus.supportedDevices" android:value="quest2|questpro|quest3|quest3s" />\n\n        <activity android:name="LauncherActivity"\n            android:excludeFromRecents="true"')
open(p,'w').write(s)
g='app/build.gradle'; t=open(g).read(); assert 'versionCode 1' in t; t=t.replace('versionCode 1','versionCode 2').replace('versionName "0.1"','versionName "0.2"'); open(g,'w').write(t)
