@echo off
chcp 65001 >nul
echo.
echo ╔══════════════════════════════════════════════════╗
echo ║         ArtBridge Veritabanı Kurulumu            ║
echo ╚══════════════════════════════════════════════════╝
echo.
echo Bu script PostgreSQL'in çalışıyor olmasını gerektirir.
echo Bağlantı: postgresql://postgres:art1234@localhost:5432/artbridge
echo.

cd /d "%~dp0.."

echo [1/4] Bağımlılıklar kontrol ediliyor...
call npm install
if %ERRORLEVEL% NEQ 0 (
    echo HATA: npm install başarısız oldu.
    pause
    exit /b 1
)

echo.
echo [2/4] Prisma Client oluşturuluyor...
call npx prisma generate
if %ERRORLEVEL% NEQ 0 (
    echo HATA: prisma generate başarısız oldu.
    pause
    exit /b 1
)

echo.
echo [3/4] Migration'lar çalıştırılıyor...
call npx prisma migrate deploy
if %ERRORLEVEL% NEQ 0 (
    echo HATA: prisma migrate deploy başarısız oldu.
    echo PostgreSQL çalışıyor mu? Bağlantı bilgilerini kontrol edin: .env dosyası
    pause
    exit /b 1
)

echo.
echo [4/4] Seed verisi yükleniyor...
call npx ts-node prisma/seed.ts
if %ERRORLEVEL% NEQ 0 (
    echo HATA: Seed başarısız oldu.
    pause
    exit /b 1
)

echo.
echo ╔══════════════════════════════════════════════════╗
echo ║           KURULUM TAMAMLANDI! ✓                  ║
echo ╠══════════════════════════════════════════════════╣
echo ║  Backend başlatmak için:  npm run dev            ║
echo ║  DB görselleştirme:       npm run db:studio      ║
echo ║  Admin girişi:            admin@artbridge.app    ║
echo ║  Tüm şifreler:            test123                ║
echo ╚══════════════════════════════════════════════════╝
echo.
pause
