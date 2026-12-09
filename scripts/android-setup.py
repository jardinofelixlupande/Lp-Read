#!/usr/bin/env python3
"""DMRead – prepara o projeto Android criado pelo Capacitor. Executar na raiz, depois de `npx cap add android`.
   1) copia o código nativo (receção de PDFs)  2) filtros de intenção PDF no manifesto
   3) arranque (splash) próprio, sem o logótipo do Capacitor  4) versão da app."""
import glob,json,os,re,sys
A='android/app/src/main/'
rd=lambda p:open(p,encoding='utf-8').read()
def wr(p,t):open(p,'w',encoding='utf-8').write(t)
def fail(m):print('ERRO:',m);sys.exit(1)
pkg=json.load(open('capacitor.config.json'))['appId']
# 1) código nativo
jdir=os.path.join(A,'java',*pkg.split('.'));os.makedirs(jdir,exist_ok=True)
for f in glob.glob('android-src/*.java'):wr(os.path.join(jdir,os.path.basename(f)),rd(f).replace('__PKG__',pkg))
print('java:',sorted(os.listdir(jdir)))
# 2) manifesto: PDF por VIEW (file/content) e SEND, só application/pdf
FILTERS="""
            <intent-filter>
                <action android:name="android.intent.action.VIEW" />
                <category android:name="android.intent.category.DEFAULT" />
                <data android:scheme="content" android:mimeType="application/pdf" />
                <data android:scheme="file" android:mimeType="application/pdf" />
            </intent-filter>
            <intent-filter>
                <action android:name="android.intent.action.SEND" />
                <category android:name="android.intent.category.DEFAULT" />
                <data android:mimeType="application/pdf" />
            </intent-filter>
        """
mp=A+'AndroidManifest.xml';m=rd(mp)
if 'REQUEST_INSTALL_PACKAGES' not in m:m=m.replace('<application','    <uses-permission android:name="android.permission.REQUEST_INSTALL_PACKAGES" />\n\n    <application',1)
mm=re.search(r'(<activity\b[^>]*android:name="[^"]*MainActivity"[^>]*>)(.*?)(</activity>)',m,re.S)
if not mm:fail('MainActivity não encontrada em AndroidManifest.xml')
tag,body,end=mm.groups()
if 'android:launchMode' not in tag:tag=tag[:-1]+' android:launchMode="singleTask">'
if 'application/pdf' not in body:body=body.rstrip()+'\n'+FILTERS
wr(mp,m[:mm.start()]+tag+body+end+m[mm.end():]);print('manifesto: filtros PDF ok')
# 2b) FileProvider: a cache tem de estar nos caminhos partilháveis (instalação da atualização)
fp=A+'res/xml/file_paths.xml';os.makedirs(A+'res/xml',exist_ok=True)
if os.path.exists(fp):
    x=rd(fp)
    if '<cache-path' not in x:wr(fp,x.replace('</paths>','    <cache-path name="dm_cache" path="." />\n</paths>'));print('file_paths: cache-path acrescentado')
else:wr(fp,'<?xml version="1.0" encoding="utf-8"?>\n<paths xmlns:android="http://schemas.android.com/apk/res/android">\n    <cache-path name="dm_cache" path="." />\n    <external-path name="my_images" path="." />\n</paths>\n');print('file_paths criado')
# 3) arranque: remove o splash.png padrão do Capacitor e usa o do DMRead (fundo + ícone centrado)
for p in glob.glob(A+'res/drawable*/splash*.png'):os.remove(p);print('removido',p)
if not os.path.exists(A+'res/drawable-nodpi/dm_splash_icon.png'):fail('falta android-res/drawable-nodpi/dm_splash_icon.png')
os.makedirs(A+'res/drawable',exist_ok=True);os.makedirs(A+'res/values',exist_ok=True)
wr(A+'res/values/dm_colors.xml','<?xml version="1.0" encoding="utf-8"?>\n<resources>\n    <color name="dm_splash_bg">#1B1A17</color>\n</resources>\n')
wr(A+'res/drawable/splash.xml','<?xml version="1.0" encoding="utf-8"?>\n<layer-list xmlns:android="http://schemas.android.com/apk/res/android">\n    <item android:drawable="@color/dm_splash_bg" />\n    <item android:width="168dp" android:height="168dp" android:gravity="center" android:drawable="@drawable/dm_splash_icon" />\n</layer-list>\n')
sp=A+'res/values/styles.xml';s=rd(sp)
mm=re.search(r'<style name="AppTheme\.NoActionBarLaunch"[^>]*>',s)
if mm:
    extra='' if 'android:windowBackground' in s else '\n        <item name="android:windowBackground">@drawable/splash</item>'
    if 'SplashScreen' in mm.group(0) and 'windowSplashScreenBackground' not in s:
        extra+='\n        <item name="windowSplashScreenBackground">@color/dm_splash_bg</item>\n        <item name="windowSplashScreenAnimatedIcon">@drawable/dm_splash_icon</item>'
    s=s[:mm.end()]+extra+s[mm.end():];wr(sp,s);print('estilo de arranque ok')
else:print('AVISO: estilo AppTheme.NoActionBarLaunch não encontrado')
# 4) versão (lida do package.json)
v=json.load(open('package.json'))['version'];a,b,c=[int(x) for x in v.split('.')];gp='android/app/build.gradle'
if os.path.exists(gp):
    g=rd(gp);g=re.sub(r'versionCode\s+\d+','versionCode %d'%(a*10000000+b*100000+c*1000+min(int(os.environ.get('BUILD') or 0),999)),g,1);g=re.sub(r'versionName\s+"[^"]*"','versionName "%s"'%v,g,1);wr(gp,g);print('versão',v)
else:print('AVISO: build.gradle não encontrado')
