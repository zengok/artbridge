import { PrismaClient, ArtCategory } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

const seedUsers = [
  {
    email: 'ayse@artbridge.app',
    username: 'aysedemir',
    displayName: 'Ayşe Demir',
    bio: 'Ressam ve illüstratör 🎨',
    category: 'RESIM' as ArtCategory,
  },
  {
    email: 'mehmet@artbridge.app',
    username: 'mehmetkara',
    displayName: 'Mehmet Kara',
    bio: 'Gitarist ve söz yazarı 🎸',
    category: 'MUZIK' as ArtCategory,
  },
  {
    email: 'zeynep@artbridge.app',
    username: 'zeynepyilmaz',
    displayName: 'Zeynep Yılmaz',
    bio: 'Dansçı ve koreograf 💃',
    category: 'DANS' as ArtCategory,
  },
  {
    email: 'can@artbridge.app',
    username: 'canustun',
    displayName: 'Can Üstün',
    bio: 'Oyuncu ve yazar 🎭',
    category: 'TIYATRO' as ArtCategory,
  },
  {
    email: 'elif@artbridge.app',
    username: 'elifkaya',
    displayName: 'Elif Kaya',
    bio: 'Fotoğraf sanatçısı 📷',
    category: 'FOTOGRAF' as ArtCategory,
  },
];

const postTitles: Record<ArtCategory, string[]> = {
  MUZIK: [
    'Yeni besteme ilk adım',
    'Klasik gitar ile Vivaldi yorumum',
    'Caz standartları - stüdyo çekimi',
    'Türk halk müziği enstrümantali',
    'Elektro gitar solo',
  ],
  TIYATRO: [
    'Hamlet monoloğum',
    'Kısa film için hazırlık',
    'Standup gösterimden bir kesit',
    'Doğaçlama tiyatro provası',
    'Sahne performansım',
  ],
  RESIM: [
    'Yağlı boya portre çalışması',
    'Sulu boya manzara',
    'Akrilik abstract eser',
    'Karakalem çalışmalarım',
    'Dijital illüstrasyonum',
  ],
  DANS: [
    'Modern dans performansı',
    'Bale pratiği',
    'Hip hop freestyle',
    'Halk oyunları gösterisi',
    'Kontemporary solo',
  ],
  EDEBIYAT: [
    'Yeni şiirimden bir kesit',
    'Kısa öykü paylaşımı',
    'Yazım sürecinden notlar',
    'Deneme yazım',
    'Günlük sayfalarımdan',
  ],
  FOTOGRAF: [
    'Sokak fotoğrafçılığı serisi',
    'Portre çekimim',
    'Doğa manzaraları',
    'Siyah beyaz deneyim',
    'Mimari fotoğraflar',
  ],
  DIGER: [
    'Sanatsal üretimim',
    'Karışık teknik çalışma',
    'Yeni projem',
    'İlhamımdan yansıyanlar',
    'Yaratıcı süreç',
  ],
};

const descriptions = [
  'Bu eserim üzerinde haftalardır çalışıyordum. Umarım beğenirsiniz!',
  'Sanatın sınırlarını zorlamak için yaptığım yeni bir çalışma.',
  'İlham aldığım anları sizinle paylaşmak istedim.',
  'Geri bildirimlerinizi merakla bekliyorum.',
  'Bu projemdeki en yeni gelişmeler.',
  'Uzun süredir üzerinde düşündüğüm bir konseptin somutlaşmış hali.',
  'Yeni tekniklerimi deniyorum, ne düşünüyorsunuz?',
];

const random = <T>(arr: T[]): T => arr[Math.floor(Math.random() * arr.length)];

async function main() {
  console.log('🌱 Seed başlıyor...');
  
  const passwordHash = await bcrypt.hash('test123', 12);
  
  const createdUsers = [];
  for (const userData of seedUsers) {
    try {
      const user = await prisma.user.upsert({
        where: { email: userData.email },
        update: {},
        create: {
          email: userData.email,
          username: userData.username,
          passwordHash,
          displayName: userData.displayName,
          bio: userData.bio,
          avatarUrl: `https://i.pravatar.cc/300?u=${userData.username}`,
        },
      });
      createdUsers.push({ ...user, category: userData.category });
      console.log(`✓ Kullanıcı oluşturuldu: ${user.displayName}`);
    } catch (error) {
      console.error(`✗ Kullanıcı oluşturulamadı: ${userData.displayName}`, error);
    }
  }
  
  for (const user of createdUsers) {
    const postCount = 3 + Math.floor(Math.random() * 3); 
    
    for (let i = 0; i < postCount; i++) {
      const titles = postTitles[user.category];
      const title = random(titles);
      const description = random(descriptions);
      const seed = Math.floor(Math.random() * 10000);
      
      try {
        const post = await prisma.post.create({
          data: {
            userId: user.id,
            category: user.category,
            title,
            description,
            mediaUrls: [`https://picsum.photos/seed/${seed}/1080/1080`] as any,
            thumbnailUrl: `https://picsum.photos/seed/${seed}/400/400`,
            mediaType: 'image',
            likeCount: Math.floor(Math.random() * 100),
            commentCount: Math.floor(Math.random() * 20),
          },
        });
        console.log(`  ✓ Gönderi: ${post.title}`);
      } catch (error) {
        console.error(`  ✗ Gönderi oluşturulamadı`, error);
      }
    }
  }
  
  console.log('🔗 Takip ilişkileri oluşturuluyor...');
  for (const user of createdUsers) {
    const othersToFollow = createdUsers
      .filter((u) => u.id !== user.id)
      .sort(() => Math.random() - 0.5)
      .slice(0, 2 + Math.floor(Math.random() * 2));
    
    for (const target of othersToFollow) {
      try {
        await prisma.follow.upsert({
          where: {
            followerId_followingId: {
              followerId: user.id,
              followingId: target.id,
            },
          },
          update: {},
          create: {
            followerId: user.id,
            followingId: target.id,
          },
        });
      } catch (error) {
      }
    }
  }
  
  const userCount = await prisma.user.count();
  const postCount = await prisma.post.count();
  const followCount = await prisma.follow.count();
  
  console.log('');
  console.log('═══════════════════════════════════════');
  console.log('✅ SEED TAMAMLANDI');
  console.log('═══════════════════════════════════════');
  console.log(`👥 Kullanıcı: ${userCount}`);
  console.log(`📸 Gönderi: ${postCount}`);
  console.log(`🔗 Takip: ${followCount}`);
  console.log('═══════════════════════════════════════');
  console.log('');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
