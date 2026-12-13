#!/usr/bin/env python3
"""LPRead – prepara o projeto Android criado pelo Capacitor. Executar na raiz, depois de `npx cap add android`.
   1) copia o código nativo (receção de PDFs)  2) filtros de intenção PDF no manifesto (e confirma que ficaram lá)
   3) nome da app (LPRead)  4) arranque (splash) próprio, sem o logótipo do Capacitor  5) versão da app.
   O applicationId/pacote NÃO muda (app.dmread.reader): mudá-lo impediria atualizar por cima das instalações anteriores."""
import glob,json,os,re,sys
A='android/app/src/main/'
rd=lambda p:open(p,encoding='utf-8').read()
def wr(p,t):open(p,'w',encoding='utf-8').write(t)
def fail(m):print('ERRO:',m);sys.exit(1)
cfg=json.load(open('capacitor.config.json'));pkg=cfg['appId'];name=cfg.get('appName','LPRead')
# 0) o pacote do Gradle tem de ser o mesmo do código Java copiado (senão a MainActivity não é encontrada)
gp='android/app/build.gradle'
if os.path.exists(gp):
    ns=re.search(r'namespace\s*=?\s*["\']([^"\']+)["\']',rd(gp))
    if ns and ns.group(1)!=pkg:fail('namespace do Gradle (%s) difere do appId (%s)'%(ns.group(1),pkg))
# 1) código nativo
jdir=os.path.join(A,'java',*pkg.split('.'));os.makedirs(jdir,exist_ok=True)
for f in glob.glob('android-src/*.java'):wr(os.path.join(jdir,os.path.basename(f)),rd(f).replace('__PKG__',pkg))
got=sorted(os.listdir(jdir));print('java:',got)
for need in ('MainActivity.java','IncomingPlugin.java','UpdaterPlugin.java'):
    if need not in got:fail('falta '+need+' em '+jdir)
if 'registerPlugin(IncomingPlugin.class)' not in rd(os.path.join(jdir,'MainActivity.java')):fail('MainActivity não regista o IncomingPlugin')
# 2) manifesto: PDF por VIEW (file/content) e SEND, só application/pdf (+ x-pdf, usado por alguns gestores de ficheiros)
FILTERS="""
            <intent-filter>
                <action android:name="android.intent.action.VIEW" />
                <category android:name="android.intent.category.DEFAULT" />
                <data android:scheme="content" android:mimeType="application/pdf" />
                <data android:scheme="file" android:mimeType="application/pdf" />
            </intent-filter>
            <intent-filter>
                <action android:name="android.intent.action.VIEW" />
                <category android:name="android.intent.category.DEFAULT" />
                <data android:scheme="content" android:mimeType="application/x-pdf" />
            </intent-filter>
            <intent-filter>
                <action android:name="android.intent.action.SEND" />
                <category android:name="android.intent.category.DEFAULT" />
                <data android:mimeType="application/pdf" />
            </intent-filter>
        """
mp=A+'AndroidManifest.xml';m=rd(mp)
mm=re.search(r'(<activity\b[^>]*android:name="[^"]*MainActivity"[^>]*>)(.*?)(</activity>)',m,re.S)
if not mm:fail('MainActivity não encontrada em AndroidManifest.xml')
tag,body,end=mm.groups()
if 'android:launchMode' not in tag:tag=tag[:-1]+' android:launchMode="singleTask">'
if 'application/pdf' not in body:body=body.rstrip()+'\n'+FILTERS
wr(mp,m[:mm.start()]+tag+body+end+m[mm.end():])
chk=rd(mp)   # confirma: o Android só oferece "Abrir com" se os filtros estiverem DENTRO da atividade principal
cm=re.search(r'<activity\b[^>]*android:name="[^"]*MainActivity"[^>]*>(.*?)</activity>',chk,re.S)
if not cm or cm.group(1).count('application/pdf')<3 or 'android.intent.action.SEND' not in cm.group(1) or 'android.intent.action.VIEW' not in cm.group(1):fail('filtros PDF não ficaram na MainActivity')
if 'android:exported="true"' not in re.search(r'<activity\b[^>]*MainActivity"[^>]*>',chk).group(0):fail('MainActivity sem android:exported="true" (obrigatório com filtros de intenção)')
if 'singleTask' not in re.search(r'<activity\b[^>]*MainActivity"[^>]*>',chk).group(0):fail('MainActivity sem launchMode singleTask')
print('manifesto: filtros PDF ok (VIEW content/file, VIEW x-pdf, SEND)')
# 3) nome da app apresentado no Android
sx=A+'res/values/strings.xml'
if os.path.exists(sx):
    s=rd(sx)
    for k in ('app_name','title_activity_main'):s=re.sub(r'(<string name="%s">)[^<]*(</string>)'%k,r'\g<1>%s\g<2>'%name,s)
    wr(sx,s);print('nome da app:',name)
else:print('AVISO: strings.xml não encontrado')
# 4) arranque: remove o splash.png padrão do Capacitor e usa o do LPRead (fundo + ícone centrado)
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
# 5) versão (lida do package.json)
v=json.load(open('package.json'))['version'];a,b,c=[int(x) for x in v.split('.')]
if os.path.exists(gp):
    g=rd(gp);g=re.sub(r'versionCode\s*=?\s*\d+','versionCode %d'%(a*10000000+b*100000+c*1000+min(int(os.environ.get('BUILD') or 0),999)),g,1);g=re.sub(r'versionName\s*=?\s*"[^"]*"','versionName "%s"'%v,g,1);wr(gp,g);print('versão',v)
else:print('AVISO: build.gradle não encontrado')
