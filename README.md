# ArtBridge

Türkiye'deki sanatçıların müzik, tiyatro, resim, dans ve edebiyat gibi alanlarda içerik paylaşabildiği sosyal medya platformu. Topluluk beğenileriyle aylık sıralamalar oluşturulur.

## Özellikler

- Email ile kayıt / giriş (JWT + refresh token)
- Fotoğraf ve video paylaşımı (Cloudinary)
- 7 sanat kategorisi: Müzik, Tiyatro, Resim, Dans, Edebiyat, Fotoğraf, Diğer
- Beğeni, yorum, takip sistemleri
- Push bildirimler (Firebase)
- Aylık kategori sıralamaları
- Moderasyon ve raporlama

## Tech Stack

| Katman | Teknoloji |
|--------|-----------|
| Backend API | Node.js + Express.js + TypeScript |
| ORM | Prisma |
| Veritabanı | PostgreSQL |
| Cache | Redis (opsiyonel) |
| Medya | Cloudinary |
| Push Bildirim | Firebase Cloud Messaging |
| Mobile | React Native + Expo (Expo Router) |
| State | Zustand + TanStack Query |

## Proje Yapısı

```
artbridge/
├── backend/
│   ├── prisma/
│   │   └── schema.prisma        # Veritabanı şeması
│   └── src/
│       ├── config/
│       │   ├── env.ts            # Tip güvenli env değişkenleri (buradan oku)
│       │   ├── database.ts       # Prisma client
│       │   ├── redis.ts          # Redis bağlantısı
│       │   ├── cloudinary.ts     # Medya yükleme
│       │   └── firebase.ts       # Push bildirimler
│       ├── controllers/          # HTTP request handler'ları
│       ├── middleware/           # Auth, validate, rate-limit vb.
│       ├── routes/               # API route tanımları (/api/v1/*)
│       ├── services/             # İş mantığı katmanı
│       └── utils/                # Yardımcı fonksiyonlar
└── mobile/
    ├── app/
    │   ├── (auth)/               # Login, register ekranları
    │   └── (tabs)/               # Feed, Keşfet, Oluştur, Bildirimler, Profil
    ├── components/               # Yeniden kullanılabilir bileşenler
    ├── services/api.ts           # Axios instance (token interceptor dahil)
    ├── store/                    # Zustand store'ları
    └── types/index.ts            # Ortak TypeScript tipleri
```

## Kurulum

### Gereksinimler

- Node.js >= 18
- PostgreSQL >= 14
- Redis (opsiyonel — yoksa cache devre dışı kalır)

### 1. Bağımlılıkları kur (root workspace)

```bash
npm install
```

### 2. Backend ortam değişkenlerini ayarla

```bash
cp backend/.env.example backend/.env
```

`backend/.env` dosyasını aç ve en az şunları doldur:

```env
DATABASE_URL="postgresql://USER:PASSWORD@localhost:5432/artbridge?schema=public"
JWT_ACCESS_SECRET="min-32-karakter-rastgele-string"
JWT_REFRESH_SECRET="min-32-karakter-baska-rastgele-string"
```

JWT secret üretmek için:

```bash
node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"
```

### 3. Veritabanını oluştur

```bash
cd backend
npx prisma migrate dev --name init
npx prisma generate
```

### 4. Backend'i başlat

```bash
# Kök dizinden
npm run dev:backend

# veya doğrudan
cd backend && npm run dev
```

Backend `http://localhost:3000` adresinde çalışır.
Sağlık kontrolü: `GET http://localhost:3000/api/v1/health`

### 5. Mobile'ı başlat

```bash
cd mobile && npx expo start
```

Expo Go uygulamasıyla QR kodu tarat veya `a` (Android emülatör) / `i` (iOS simülatör) tuşuna bas.

---

## API Endpointleri

Tüm endpointler `/api/v1` prefixi ile başlar.

| Method | Route | Açıklama |
|--------|-------|----------|
| `POST` | `/auth/register` | Kayıt |
| `POST` | `/auth/login` | Giriş |
| `POST` | `/auth/refresh` | Token yenile |
| `POST` | `/auth/logout` | Çıkış |
| `GET` | `/posts` | Feed |
| `POST` | `/posts` | Yeni gönderi |
| `GET` | `/posts/:id` | Gönderi detay |
| `GET` | `/users/:username` | Profil |
| `POST` | `/users/:id/follow` | Takip et |
| `GET` | `/rankings` | Aylık sıralamalar |
| `GET` | `/notifications` | Bildirimler |

## Geliştirme Komutları

```bash
# Backend'i lint'le
cd backend && npm run lint

# Mobile'ı lint'le
cd mobile && npm run lint

# Tüm projeyi formatla (root'tan)
npm run format

# Prisma Studio (veritabanı GUI)
cd backend && npx prisma studio

# Şema değişikliğinden sonra migrate
cd backend && npx prisma migrate dev --name <degisiklik_adi>
```

## Versiyon

`1.0.0` — Beta
