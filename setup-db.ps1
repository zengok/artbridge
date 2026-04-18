# ArtBridge — Veritabani Kurulum Scripti
# Antigravity / PowerShell terminalinde calistirin:
#   cd C:\artbridge
#   .\setup-db.ps1

Write-Host "ArtBridge Veritabani Kurulumu" -ForegroundColor Cyan
Write-Host "================================" -ForegroundColor Cyan

# 1. Prisma client olustur (yeni schema modellerini TypeScript'e tanitir)
Write-Host "`n[1/4] Prisma client olusturuluyor..." -ForegroundColor Yellow
Set-Location "$PSScriptRoot\backend"
npx prisma generate
if ($LASTEXITCODE -ne 0) { Write-Host "HATA: prisma generate basarisiz" -ForegroundColor Red; exit 1 }
Write-Host "OK" -ForegroundColor Green

# 2. Docker servislerini baslat (PostgreSQL, Redis, MinIO)
Write-Host "`n[2/4] Docker servisleri baslatiliyor..." -ForegroundColor Yellow
Set-Location $PSScriptRoot
docker-compose up -d postgres redis minio
if ($LASTEXITCODE -ne 0) { Write-Host "UYARI: Docker baslatma basarisiz — manuel baslatmaniz gerekebilir" -ForegroundColor Red }
else { Write-Host "OK — PostgreSQL:5432, Redis:6379, MinIO:9000" -ForegroundColor Green }

# 3. DB'nin hazir olmasini bekle
Write-Host "`n[3/4] PostgreSQL hazir olana kadar bekleniyor..." -ForegroundColor Yellow
$maxRetries = 10
$retryCount = 0
do {
    Start-Sleep -Seconds 2
    $retryCount++
    $result = docker exec artbridge_postgres pg_isready -U postgres 2>&1
} while ($result -notmatch "accepting" -and $retryCount -lt $maxRetries)

if ($retryCount -eq $maxRetries) {
    Write-Host "UYARI: PostgreSQL hazir olmayabilir. Manuel kontrol edin." -ForegroundColor Red
} else {
    Write-Host "OK — PostgreSQL hazir" -ForegroundColor Green
}

# 4. Migration calistir (yeni tablolari olustur: Share, SavedPost, Story, Message vb.)
Write-Host "`n[4/4] Veritabani migration calistiriliyor..." -ForegroundColor Yellow
Set-Location "$PSScriptRoot\backend"
npx prisma migrate deploy
if ($LASTEXITCODE -ne 0) {
    Write-Host "migrate deploy basarisiz, dev mode deneniyor..." -ForegroundColor Yellow
    npx prisma migrate dev --name "add_share_savedpost_story_messaging_viewcount"
}
if ($LASTEXITCODE -ne 0) { Write-Host "HATA: Migration basarisiz" -ForegroundColor Red; exit 1 }
Write-Host "OK" -ForegroundColor Green

Write-Host "`n================================" -ForegroundColor Cyan
Write-Host "Kurulum tamamlandi!" -ForegroundColor Green
Write-Host "Backend baslatmak icin: cd backend && npm run dev" -ForegroundColor White
Write-Host "MinIO konsolu: http://localhost:9001 (minioadmin/minioadmin)" -ForegroundColor White
Write-Host "================================" -ForegroundColor Cyan
