import 'dotenv/config';
import { PrismaClient, ArtCategory } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

const MOCK_IMAGES = [
  'https://picsum.photos/seed/art1/800/800',
  'https://picsum.photos/seed/art2/800/800',
  'https://picsum.photos/seed/art3/800/800',
  'https://picsum.photos/seed/art4/800/800',
  'https://picsum.photos/seed/art5/800/800',
  'https://picsum.photos/seed/art6/800/800',
  'https://picsum.photos/seed/art7/800/800',
  'https://picsum.photos/seed/art8/800/800',
  'https://picsum.photos/seed/art9/800/800',
  'https://picsum.photos/seed/art10/800/800',
];

const USERS = [
  { email: 'muzisyen@artbridge.com', username: 'elif_muzik', displayName: 'Elif Kaya', bio: '🎵 Klasik gitar ve piyano tutkunu', artCategories: [ArtCategory.MUZIK], avatar: 'https://i.pravatar.cc/150?u=elif' },
  { email: 'ressam@artbridge.com', username: 'ahmet_ressam', displayName: 'Ahmet Çelik', bio: '🎨 Soyut ve empresyonizm üzerine çalışıyorum', artCategories: [ArtCategory.RESIM, ArtCategory.FOTOGRAF], avatar: 'https://i.pravatar.cc/150?u=ahmet' },
  { email: 'dansci@artbridge.com', username: 'zeynep_dans', displayName: 'Zeynep Arslan', bio: '💃 Flamenko ve çağdaş dans', artCategories: [ArtCategory.DANS], avatar: 'https://i.pravatar.cc/150?u=zeynep' },
  { email: 'yazar@artbridge.com', username: 'mehmet_yazar', displayName: 'Mehmet Demir', bio: '📝 Şiir ve kısa hikaye yazarı', artCategories: [ArtCategory.EDEBIYAT], avatar: 'https://i.pravatar.cc/150?u=mehmet' },
  { email: 'tiyatro@artbridge.com', username: 'selin_sahne', displayName: 'Selin Yıldız', bio: '🎭 Tiyatro oyuncusu ve yönetmen', artCategories: [ArtCategory.TIYATRO], avatar: 'https://i.pravatar.cc/150?u=selin' },
];

const POSTS_DATA = [
  { title: 'Gitar Solosu', description: 'Bugün yeni bir gitar solosu kaydettim 🎸', category: ArtCategory.MUZIK },
  { title: 'Soyut Dizi', description: 'Yeni soyut serimden bir eser', category: ArtCategory.RESIM },
  { title: 'Sahne Anı', description: 'Dün geceki gösterimden bir kare 💃', category: ArtCategory.DANS },
  { title: 'Şiir: Yağmur', description: 'Sonbahar yağmurundan ilham aldım...', category: ArtCategory.EDEBIYAT },
  { title: 'Provadan Kareler', description: 'Yeni piyesimizin provaları devam ediyor!', category: ArtCategory.TIYATRO },
  { title: 'Piyano Etüdü', description: 'Chopin Etüt No.12 çalışması', category: ArtCategory.MUZIK },
  { title: 'Renk Denemesi', description: 'Turuncu ve mavi... zıtlıkların uyumu', category: ArtCategory.RESIM },
  { title: 'Sokak Fotoğrafçılığı', description: 'Beyoğlu sokaklarından kareler 📷', category: ArtCategory.FOTOGRAF },
];

async function main() {
  console.log('🌱 Seed başlıyor...');

  // Mevcut test verilerini temizle (isteğe bağlı)
  await prisma.like.deleteMany({});
  await prisma.comment.deleteMany({});
  await prisma.post.deleteMany({});
  await prisma.follow.deleteMany({});
  await prisma.notification.deleteMany({});
  await prisma.user.deleteMany({ where: { email: { in: USERS.map(u => u.email) } } });

  const hashedPassword = await bcrypt.hash('Password123!', 10);
  const createdUsers = [];

  // Kullanıcıları oluştur
  for (const user of USERS) {
    const created = await prisma.user.create({
      data: {
        email: user.email,
        username: user.username,
        displayName: user.displayName,
        bio: user.bio,
        passwordHash: hashedPassword,
        avatarUrl: user.avatar,
        artCategories: user.artCategories,
      }
    });
    createdUsers.push(created);
    console.log(`✅ Kullanıcı oluşturuldu: ${created.username}`);
  }

  // Takip ilişkileri
  for (let i = 0; i < createdUsers.length; i++) {
    for (let j = 0; j < createdUsers.length; j++) {
      if (i !== j) {
        await prisma.follow.create({
          data: {
            followerId: createdUsers[i].id,
            followingId: createdUsers[j].id,
          }
        }).catch(() => {}); // ignore duplicates
      }
    }
  }
  console.log('✅ Takip ilişkileri oluşturuldu');

  // Gönderileri oluştur
  const createdPosts = [];
  for (let i = 0; i < POSTS_DATA.length; i++) {
    const userIndex = i % createdUsers.length;
    const post = await prisma.post.create({
      data: {
        userId: createdUsers[userIndex].id,
        title: POSTS_DATA[i].title,
        description: POSTS_DATA[i].description,
        category: POSTS_DATA[i].category,
        mediaUrls: [MOCK_IMAGES[i % MOCK_IMAGES.length]],
        thumbnailUrl: MOCK_IMAGES[i % MOCK_IMAGES.length],
        likeCount: 0,
        commentCount: 0,
      }
    });
    createdPosts.push(post);
  }
  console.log(`✅ ${createdPosts.length} gönderi oluşturuldu`);

  // Beğeniler
  let likeCount = 0;
  for (const post of createdPosts) {
    for (const user of createdUsers) {
      if (user.id !== post.userId && Math.random() > 0.4) {
        await prisma.like.create({
          data: { userId: user.id, postId: post.id }
        }).catch(() => {});
        await prisma.post.update({
          where: { id: post.id },
          data: { likeCount: { increment: 1 } }
        });
        likeCount++;
      }
    }
  }
  console.log(`✅ ${likeCount} beğeni oluşturuldu`);

  // Yorumlar
  const sampleComments = [
    'Harika bir eser! 👏',
    'Çok etkileyici, tebrikler 🎉',
    'Bu renk kullanımı mükemmel',
    'Devamını sabırsızlıkla bekliyorum!',
    'Paylaşım için teşekkürler ❤️',
  ];

  let commentCount = 0;
  for (const post of createdPosts.slice(0, 4)) {
    for (let i = 0; i < 3; i++) {
      const user = createdUsers[i % createdUsers.length];
      if (user.id !== post.userId) {
        await prisma.comment.create({
          data: {
            userId: user.id,
            postId: post.id,
            content: sampleComments[commentCount % sampleComments.length],
          }
        });
        await prisma.post.update({
          where: { id: post.id },
          data: { commentCount: { increment: 1 } }
        });
        commentCount++;
      }
    }
  }
  console.log(`✅ ${commentCount} yorum oluşturuldu`);

  console.log('\n🎉 Seed tamamlandı!');
  console.log('👤 Test kullanıcıları:');
  for (const user of USERS) {
    console.log(`   ${user.email} / Password123!`);
  }
}

main()
  .catch((e) => {
    console.error('❌ Seed hatası:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
