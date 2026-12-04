$ErrorActionPreference = 'Stop'

$RepoRoot = Resolve-Path (Join-Path $PSScriptRoot '..')
$AndroidSdk = Join-Path $env:LOCALAPPDATA 'Android\Sdk'
$BuildTools = Join-Path $AndroidSdk 'build-tools\34.0.0'
$PlatformJar = Join-Path $AndroidSdk 'platforms\android-34\android.jar'
$JdkHome = 'C:\Program Files\Java\jdk-17'

$env:JAVA_HOME = $JdkHome
$env:PATH = "$JdkHome\bin;$BuildTools;$env:PATH"

$BuildDir = Join-Path $PSScriptRoot 'build'
$AssetsWww = Join-Path $BuildDir 'assets\www'
$ResOut = Join-Path $BuildDir 'res.zip'
$GenDir = Join-Path $BuildDir 'gen'
$ClassesDir = Join-Path $BuildDir 'classes'
$DexDir = Join-Path $BuildDir 'dex'
$DistDir = Join-Path $RepoRoot 'dist'
$UnalignedApk = Join-Path $BuildDir 'app-unaligned.apk'
$AlignedApk = Join-Path $BuildDir 'app-aligned.apk'
$FinalApk = Join-Path $DistDir 'ARVIX-Consultancy.apk'
$Keystore = Join-Path $BuildDir 'debug.keystore'

if (Test-Path $BuildDir) { Remove-Item $BuildDir -Recurse -Force }
New-Item -ItemType Directory -Path $AssetsWww, $GenDir, $ClassesDir, $DexDir, $DistDir -Force | Out-Null

# 1. Stage web assets cleanly into APK www/
Copy-Item (Join-Path $RepoRoot 'index.html') $AssetsWww
Copy-Item (Join-Path $RepoRoot 'manifest.webmanifest') $AssetsWww
Copy-Item (Join-Path $RepoRoot 'assets') (Join-Path $AssetsWww 'assets') -Recurse
New-Item -ItemType Directory -Path (Join-Path $AssetsWww 'data') -Force | Out-Null
Copy-Item (Join-Path $RepoRoot 'data\catalog.json') (Join-Path $AssetsWww 'data\catalog.json')

$HtmlFolders = @(
  'dashboard_page', 'dashboard_mobile',
  'explore_services', 'explore_services_mobile',
  'service_detail_dynamic', 'service_detail_mobile_dynamic',
  'graphic_design_service_detail', 'graphic_design_detail_mobile',
  'itr_gst_return_service_detail', 'itr_gst_return_detail_mobile',
  'material_trading_service_detail', 'material_trading_detail_mobile',
  'project_engineering_service_detail', 'project_engineering_detail_mobile',
  'order_confirmation_tracking', 'order_tracking_mobile',
  'user_portfolio_page', 'user_portfolio_mobile',
  'admin_portal', 'client_portal', 'partner_onboarding'
)
foreach ($folder in $HtmlFolders) {
  $srcPath = Join-Path $RepoRoot $folder
  if (Test-Path $srcPath) {
    Copy-Item $srcPath (Join-Path $AssetsWww $folder) -Recurse
  }
}

# 2. Compile Android resources
& "$BuildTools\aapt2.exe" compile --dir (Join-Path $PSScriptRoot 'res') -o $ResOut
if ($LASTEXITCODE -ne 0) { throw 'aapt2 compile failed' }

# 3. Link resources cleanly (add assets with POSIX forward slashes via jar below)
& "$BuildTools\aapt2.exe" link `
  -o $UnalignedApk `
  -I $PlatformJar `
  --manifest (Join-Path $PSScriptRoot 'AndroidManifest.xml') `
  --java $GenDir `
  $ResOut
if ($LASTEXITCODE -ne 0) { throw 'aapt2 link failed' }

# 4. Compile Java sources
$JavaFiles = Get-ChildItem (Join-Path $PSScriptRoot 'src'), $GenDir -Filter '*.java' -Recurse | Select-Object -ExpandProperty FullName
& "$JdkHome\bin\javac.exe" --release 11 -classpath $PlatformJar -d $ClassesDir $JavaFiles
if ($LASTEXITCODE -ne 0) { throw 'javac failed' }

# 5. Convert .class to classes.dex
$ClassFiles = Get-ChildItem $ClassesDir -Filter '*.class' -Recurse | Select-Object -ExpandProperty FullName
& "$BuildTools\d8.bat" --lib $PlatformJar --min-api 24 --output $DexDir $ClassFiles
if ($LASTEXITCODE -ne 0) { throw 'd8 failed' }

# 6. Inject classes.dex and POSIX-path web assets into APK archive via JDK jar
& "$JdkHome\bin\jar.exe" uf $UnalignedApk -C $DexDir classes.dex -C $BuildDir assets
if ($LASTEXITCODE -ne 0) { throw 'jar update failed' }

# 7. Align APK cleanly
& "$BuildTools\zipalign.exe" -f -p 4 $UnalignedApk $AlignedApk
if ($LASTEXITCODE -ne 0) { throw 'zipalign failed' }

# 8. Generate debug keystore and sign APK (v2/v3)
& "$JdkHome\bin\keytool.exe" -genkeypair -v -keystore $Keystore -storepass android -alias androiddebugkey -keypass android -keyalg RSA -keysize 2048 -validity 10000 -dname "CN=ARVIX Consultancy,O=ARVIX,C=IN" | Out-Null
if ($LASTEXITCODE -ne 0) { throw 'keytool failed' }

& "$BuildTools\apksigner.bat" sign --ks $Keystore --ks-pass pass:android --key-pass pass:android --out $FinalApk $AlignedApk
if ($LASTEXITCODE -ne 0) { throw 'apksigner sign failed' }

Write-Output "APK_READY: $FinalApk"
Get-Item $FinalApk | Select-Object FullName, Length
