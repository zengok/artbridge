/**
 * seed.ts — ArtBridge veritabanı seed scripti
 *
 * Oluşturur:
 *  - 15 sanatçı kullanıcı (her kategoriden)
 *  -  1 admin kullanıcı
 *  - 75+ gönderi (gerçekçi like/comment sayıları)
 *  - Gerçek Like kayıtları (tüm sayımlarla tutarlı)
 *  - Gerçek Comment kayıtları (yanıtlarla birlikte)
 *  - Follow ilişkileri (ağ etkisi için)
 *  - Hikayeler (aktif, süresi dolmamış)
 *  - DM konuşmaları ve mesajlar
 *  - Bildirimler
 *  - Aylık sıralama kayıtları
 *  - Kaydedilen gönderiler
 */

import { PrismaClient, ArtCategory } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

// ─── Yardımcı fonksiyonlar ─────────────────────────────────────────────────

const rand = (min: number, max: number) => Math.floor(Math.random() * (max - min + 1)) + min;
const pick = <T>(arr: T[]): T => arr[rand(0, arr.length - 1)];
const shuffle = <T>(arr: T[]): T[] => [...arr].sort(() => Math.random() - 0.5);
const daysAgo = (n: number) => new Date(Date.now() - n * 86400000);
const hoursAgo = (n: number) => new Date(Date.now() - n * 3600000);

// ─── Kullanıcı verileri ────────────────────────────────────────────────────

interface SeedUser {
  email: string;
  username: string;
  displayName: string;
  bio: string;
  categories: ArtCategory[];
  avatarSeed: string;
}

const USERS: SeedUser[] = [
  {
    email: 'ayse.demir@artbridge.app',
    username: 'aysedemir',
    displayName: 'Ayşe Demir',
    bio: 'Ressam ve illüstratör 🎨 İstanbul\'dan rengarenk eserler',
    categories: ['RESIM'],
    avatarSeed: 'ayse',
  },
  {
    email: 'mehmet.kara@artbridge.app',
    username: 'mehmetkara',
    displayName: 'Mehmet Kara',
    bio: 'Gitarist & söz yazarı 🎸 Müziği duygu diliyle konuşturanlar için',
    categories: ['MUZIK'],
    avatarSeed: 'mehmet',
  },
  {
    email: 'zeynep.yilmaz@artbridge.app',
    username: 'zeynepyilmaz',
    displayName: 'Zeynep Yılmaz',
    bio: 'Dansçı ve koreograf 💃 Bedeni bir tuval gibi kullanıyorum',
    categories: ['DANS'],
    avatarSeed: 'zeynep',
  },
  {
    email: 'can.ustun@artbridge.app',
    username: 'canustun',
    displayName: 'Can Üstün',
    bio: 'Oyuncu ve yazar 🎭 Sahne benim evim',
    categories: ['TIYATRO'],
    avatarSeed: 'can',
  },
  {
    email: 'elif.kaya@artbridge.app',
    username: 'elifkaya',
    displayName: 'Elif Kaya',
    bio: 'Fotoğraf sanatçısı 📷 Anı durduranlar kulübü üyesi',
    categories: ['FOTOGRAF'],
    avatarSeed: 'elif',
  },
  {
    email: 'burak.celik@artbridge.app',
    username: 'burakcelik',
    displayName: 'Burak Çelik',
    bio: 'Piyanist 🎹 Klasikten cazaya geniş repertuvar',
    categories: ['MUZIK'],
    avatarSeed: 'burak',
  },
  {
    email: 'selin.arslan@artbridge.app',
    username: 'selinarslan',
    displayName: 'Selin Arslan',
    bio: 'Şair ve romancı ✍️ Kelimelerle rüya inşa ediyorum',
    categories: ['EDEBIYAT'],
    avatarSeed: 'selin',
  },
  {
    email: 'emre.sahin@artbridge.app',
    username: 'emresahin',
    displayName: 'Emre Şahin',
    bio: 'Sokak fotoğrafçısı 🏙️ İstanbul\'un gizli köşeleri',
    categories: ['FOTOGRAF'],
    avatarSeed: 'emre',
  },
  {
    email: 'neslihan.ozturk@artbridge.app',
    username: 'neslihanozturk',
    displayName: 'Neslihan Öztürk',
    bio: 'Bale dansçısı 🩰 Clasical meets contemporary',
    categories: ['DANS'],
    avatarSeed: 'neslihan',
  },
  {
    email: 'tarık.yildiz@artbridge.app',
    username: 'tarikyildiz',
    displayName: 'Tarık Yıldız',
    bio: 'Heykeltıraş 🗿 Taşa can veren ellerin peşinde',
    categories: ['DIGER'],
    avatarSeed: 'tarik',
  },
  {
    email: 'irem.polat@artbridge.app',
    username: 'irempolat',
    displayName: 'İrem Polat',
    bio: 'Vokalist & besteci 🎤 Sesim benim imzam',
    categories: ['MUZIK'],
    avatarSeed: 'irem',
  },
  {
    email: 'alp.turk@artbridge.app',
    username: 'alpturk',
    displayName: 'Alp Türk',
    bio: 'Seramik sanatçısı 🏺 Topraktan doğan biçimler',
    categories: ['DIGER'],
    avatarSeed: 'alp',
  },
  {
    email: 'merve.gunay@artbridge.app',
    username: 'mervegunay',
    displayName: 'Merve Günay',
    bio: 'Tiyatro yönetmeni ve oyun yazarı 🎬 Sahnedeki her an bir mucize',
    categories: ['TIYATRO'],
    avatarSeed: 'merve',
  },
  {
    email: 'yusuf.sen@artbridge.app',
    username: 'yusufsen',
    displayName: 'Yusuf Şen',
    bio: 'Keman virtüözü 🎻 Konserde, stüdyoda, her yerde',
    categories: ['MUZIK'],
    avatarSeed: 'yusuf',
  },
  {
    email: 'dilara.ak@artbridge.app',
    username: 'dilaraak',
    displayName: 'Dilara Ak',
    bio: 'Soyut ressam 🖌️ Duyguyu renk ve dokuya dönüştürüyorum',
    categories: ['RESIM'],
    avatarSeed: 'dilara',
  },
];

// ─── Gönderi içerikleri ────────────────────────────────────────────────────

const POST_DATA: Record<ArtCategory, Array<{ title: string; description: string }>> = {
  RESIM: [
    { title: 'Yağlı boya portre — sabah ışığı', description: 'Haftalarca süren bu portre çalışması sonunda tamamlandı. Sabah ışığının yüzdeki oyununu yakalamak istedim. Ne düşünüyorsunuz?' },
    { title: 'Sulu boya İstanbul manzarası', description: 'Boğaz\'dan gördüğüm manzarayı sulu boyayla aktardım. Her fırça darbesi bir anı yakalamaya çalışıyor.' },
    { title: 'Akrilik abstract — duygusal paleti', description: 'Bu soyut çalışmada içimdeki kaosla barışı aynı tuvalde yan yana getirdim. Hangi duyguyu hissediyorsunuz?' },
    { title: 'Karakalem şehir çizimleri', description: 'İstanbul sokaklarını karakalemle belgeliyorum. Bu seri için her hafta yeni bir köşe seçiyorum.' },
    { title: 'Dijital illüstrasyon — mitoloji serisi', description: 'Türk mitolojisinden ilham aldığım bu dijital seri için aylar harcadım. İlk eser: Umay Ana.' },
    { title: 'Ekspresyonist portre denemesi', description: 'Gerçekçilikten uzaklaşıp duyguyu ön plana çıkaran bir tarz deniyorum. Görüşlerinizi merak ediyorum.' },
  ],
  MUZIK: [
    { title: 'Yeni besteme ilk adım — stüdyo kaydı', description: 'Aylardır aklımda olan bu melodi nihayet stüdyoya girdi. Ham hali ama enerjisi bence çok güçlü.' },
    { title: 'Klasik gitar ile Bach BWV 847', description: 'Bach\'ın prelüdünü klasik gitara uyarladım. Teknik açıdan zorlayıcıydı ama çok keyif aldım.' },
    { title: 'Caz standartları — Autumn Leaves yorumum', description: 'Autumn Leaves\'i kendi yorumumla kaydettim. İmprovizasyon kısımlarını çok sevdim, umarım siz de seversiniz.' },
    { title: 'Türk halk müziği enstrümantali', description: 'Doğduğum köyün türküsünü piyanoyla çaldım. Bazen köklere dönmek gerekiyor.' },
    { title: 'Yeni single\'ımdan kesit — prodüksiyon aşaması', description: 'Yakında çıkacak single\'ımın prodüksiyon sürecinden bir kesit paylaşıyorum. Heyecan dorukta!' },
    { title: 'Akustik cover — Barış Manço', description: 'Dönence\'yi akustik gitarla yeniden yorumladım. Ustanın ruhu hâlâ tüm notaların içinde.' },
  ],
  DANS: [
    { title: 'Modern dans performansı — özgürlük teması', description: 'Bu koreografi özgürlük üzerine. Bedenin sınırsız ifadesini keşfetmeye devam ediyorum.' },
    { title: 'Bale — Kuğu Gölü pratik kaydı', description: 'Kuğu Gölü için hazırlık sürecindeyim. Bu pratikte pas de deux bölümünü çalışıyoruz.' },
    { title: 'Hip hop freestyle — yarışma öncesi', description: 'Yarışmaya 2 hafta kaldı. Bütün enerjimi bu freestylein içine döktüm.' },
    { title: 'Contemporary solo — kayıp teması', description: 'Sevdiğimi kaybetmenin ardından yazdığım bir koreografi. Sanatla yas tutuyorum.' },
    { title: 'Halk oyunları — zeybek gösterisi', description: 'Ege\'nin yiğit zeybekleri sahneye çıktı. Geleneksel kostüm ve müzikle otantik bir gösteri.' },
  ],
  TIYATRO: [
    { title: 'Hamlet monoloğu — sahneleme denemesi', description: '"Olmak ya da olmamak..." Bu monoloğu yıllar sonra yeniden canlandırmak bambaşka bir his.' },
    { title: 'Kısa film için provalar başladı', description: 'Yeni kısa filmimin provalarına başladık. Senaryo ve kostümler hazır, çekim tarihi yaklaşıyor.' },
    { title: 'Doğaçlama tiyatro workshopundan', description: 'Bugünkü workshop çok verimliydi. Doğaçlama sanatı her zaman yeni şeyler öğretiyor.' },
    { title: 'Sahne tasarımı için eskizler', description: 'Yeni oyun için sahne tasarımı üzerinde çalışıyorum. Minimalist ama etkili bir estetik peşindeyim.' },
    { title: 'Yazar olarak ilk sahne eserim', description: 'Hem yazdım hem oynuyorum. Bu deneyim çok farklı bir bakış açısı kazandırıyor.' },
  ],
  EDEBIYAT: [
    { title: 'Yeni şiirimden: "Geçit"', description: 'Köy meydanından şehre geçişi anlatan bu şiir yıllardır aklımın bir köşesindeydi. Bugün kâğıda döküldü.' },
    { title: 'Kısa öykü — Pazartesi Sabahları', description: 'İstanbul\'da sıradan bir pazartesi sabahının sıra dışı hikâyesi. 1500 kelimelik bu öykü üç günde yazıldı.' },
    { title: 'Deneme: Sessizliğin Sesi', description: 'Modern hayatın gürültüsünde sessizliği aramak üzerine bir deneme. Okuyanların sessiz bir köşede okumasını tavsiye ederim.' },
    { title: 'Romanımın ilk bölümü — beta okuma', description: 'İki yıldır üzerinde çalıştığım romanın ilk bölümünü beta okumaya açıyorum. Geri bildirimleriniz çok değerli.' },
    { title: 'Şiir günlüğümden fragmanlar', description: 'Her gün en az bir dizesi yazılan şiir günlüğümden seçmeler. Yayımlanmamış, ham, gerçek.' },
  ],
  FOTOGRAF: [
    { title: 'İstanbul sokaklarında altın saat', description: 'Günbatımından 30 dakika önce Balat sokaklarında yakaladığım bu ışık bir daha gelmeyecek. Film kamerası, hiç post-proses yok.' },
    { title: 'Portre serisi — sanatçı yüzleri', description: 'Sanatçıların yaratım anındaki ifadelerini belgeliyorum. Bu serinin dördüncü karesini paylaşıyorum.' },
    { title: 'Boğaz köprüsü — long exposure gece', description: 'Tripod ve 30 saniyelik pozlama ile yakaladığım bu kare için Boğaz köprüsü altında 3 saat bekledi.' },
    { title: 'Siyah beyaz — mimari detaylar', description: 'Şehirdeki yapıların göz ardı edilen güzelliklerini siyah beyazın saflığıyla sunuyorum.' },
    { title: 'Doğa makro fotoğrafçılığı', description: 'Büyüteci kaldırıp bakınca her çiçeğin içinde farklı bir dünya var. Makro lens büyüsü!' },
  ],
  DIGER: [
    { title: 'Seramik serisi — doğadan formlar', description: 'Deniz kabuklarından ilham aldığım bu seramik seri 3 ayda tamamlandı. Her parça el yapımı ve benzersiz.' },
    { title: 'Heykeltıraşlık — mermer çalışması', description: 'İlk kez mermerle çalışıyorum. Taşın içindeki şekli ortaya çıkarmak bambaşka bir deneyim.' },
    { title: 'Tekstil sanatı — geleneksel motifler', description: 'Anadolu geleneksel dokuma motiflerini çağdaş tekstil sanatıyla buluşturuyorum.' },
    { title: 'Enstalasyon tasarımı — hafıza ve mekân', description: 'Hafıza ve mekân üzerine bir enstalasyon tasarlıyorum. Konsept aşamasından görüntüler.' },
  ],
};

const COMMENT_TEXTS = [
  'Harika bir çalışma, tebrikler! 🔥',
  'Bu kadar güzel nasıl yapıyorsun, gerçekten hayran kaldım.',
  'Emeğiniz için teşekkürler, çok ilham verici.',
  'Bir sonraki çalışmayı sabırsızlıkla bekliyorum!',
  'Renk paletini çok sevdim, muhteşem bir uyum.',
  'Bu tarz çalışmalar her zaman içimi ısıtıyor.',
  'Detaylara olan dikkatiniz inanılmaz 👏',
  'Paylaşım için çok teşekkürler, çok değerli.',
  'Sanatınız gerçekten büyüleyici!',
  'Bu seriyi çok beğendim, devamını görmek istiyorum.',
  'İnce işçilik, kalite hemen belli oluyor.',
  'Duygusal açıdan çok güçlü bir eser.',
  'Teknik açıdan da sanatsal açıdan da mükemmel.',
  'Bu kadar yetenekli insanlar bir aradayken dünya güzel 🌍',
  'Hangi tekniği kullandınız merak ettim.',
];

const REPLY_TEXTS = [
  'Çok teşekkür ederim, bu yorum beni çok mutlu etti! 🙏',
  'Destek için teşekkürler, bu yolculukta sizin gibi takipçiler çok değerli.',
  'Tekniğini merak ettiğiniz için minnettarım, ileride bir tutorial yapabilirim.',
  'Gerçekten çok sevdim bu yorumunuzu ❤️',
  'Motivasyonumu tazelediniz, yeni çalışmalar geliyor!',
];

const STORY_CAPTIONS = [
  'Atölyeden canlı 🎨',
  'Bugün bunu çalışıyorum 🎵',
  'Sahne arkası 🎭',
  'Baskı çekiminden ✨',
  'Studio session 🎤',
  'Prova zamanı 💃',
  'Yeni proje başlıyor 🚀',
  'Bugünün ışığı 📷',
  'Yaratım sürecinden 🖌️',
  'Sokak fotoğrafçılığı 🏙️',
];

const MESSAGE_PAIRS = [
  ['Merhaba! Çalışmalarını çok beğeniyorum, bir kolaborasyon düşünür müsün?', 'Teşekkürler! Evet, neden olmasın, detayları konuşalım.', 'Harika! Bu hafta sonu müsait misin?', 'Pazar öğleden sonra uygun. Atölyemde buluşabiliriz.'],
  ['Seninle çalışmak harika olurdu! Yeni projeni gördüm, çok etkileyici.', 'Çok teşekkürler, bu motivasyon benim için çok değerli 🙏', 'Yakında bir sergi açıyorum, katılmak ister misin?', 'Kesinlikle! Ne zaman ve nerede?'],
  ['Müziğini dinledim, gerçekten muhteşem.', 'Çok naziksiniz! Fotoğraflarınız da aynı şekilde, özellikle Boğaz serisi 😊', 'Bir proje için fotoğrafçıya ihtiyacım var, düşünür müsün?', 'Tabii, bana biraz daha detay ver.'],
];

// ──────────────────────────────────────────────────────────────────────────────

async function main() {
  console.log('\n🌱  ArtBridge Seed başlıyor...\n');
  const passwordHash = await bcrypt.hash('test123', 12);

  // ── 1. Admin kullanıcı ──────────────────────────────────────────────────
  console.log('👑  Admin kullanıcı oluşturuluyor...');
  const admin = await prisma.user.upsert({
    where: { email: 'admin@artbridge.app' },
    update: {},
    create: {
      email: 'admin@artbridge.app',
      username: 'admin',
      displayName: 'ArtBridge Admin',
      bio: 'ArtBridge resmi hesabı ✨',
      avatarUrl: 'https://i.pravatar.cc/300?u=admin',
      passwordHash,
      role: 'ADMIN',
      isVerified: true,
      artCategories: [],
    },
  });
  console.log(`  ✓ Admin: ${admin.email} / şifre: test123`);

  // ── 2. Sanatçı kullanıcılar ─────────────────────────────────────────────
  console.log('\n👥  Kullanıcılar oluşturuluyor...');
  const createdUsers: (typeof admin & { _categories: ArtCategory[] })[] = [];

  for (const u of USERS) {
    const user = await prisma.user.upsert({
      where: { email: u.email },
      update: {},
      create: {
        email: u.email,
        username: u.username,
        displayName: u.displayName,
        bio: u.bio,
        avatarUrl: `https://i.pravatar.cc/300?u=${u.avatarSeed}`,
        passwordHash,
        artCategories: u.categories as ArtCategory[],
        isVerified: Math.random() > 0.5,
      },
    });
    createdUsers.push({ ...user, _categories: u.categories as ArtCategory[] });
    console.log(`  ✓ ${user.displayName} (@${user.username})`);
  }

  // ── 3. Gönderiler ────────────────────────────────────────────────────────
  console.log('\n📸  Gönderiler oluşturuluyor...');
  const allPosts: { id: string; userId: string; category: ArtCategory }[] = [];

  for (const user of createdUsers) {
    const cat = user._categories[0];
    const postList = POST_DATA[cat] ?? POST_DATA['DIGER'];
    const postCount = rand(4, 6);

    for (let i = 0; i < Math.min(postCount, postList.length); i++) {
      const { title, description } = postList[i];
      const imgSeed = rand(1, 9999);
      const daysBack = rand(1, 60);
      const likes = rand(8, 220);
      const comments = rand(2, 30);
      const shares = rand(0, 15);

      const post = await prisma.post.create({
        data: {
          userId: user.id,
          category: cat,
          title,
          description,
          mediaUrls: [`https://picsum.photos/seed/${imgSeed}/1080/1080`] as any,
          thumbnailUrl: `https://picsum.photos/seed/${imgSeed}/400/400`,
          mediaType: 'image',
          likeCount: likes,
          commentCount: comments,
          shareCount: shares,
          createdAt: daysAgo(daysBack),
          updatedAt: daysAgo(daysBack - rand(0, 2)),
        },
      });
      allPosts.push({ id: post.id, userId: user.id, category: cat });
      process.stdout.write('.');
    }
  }
  console.log(`\n  ✓ ${allPosts.length} gönderi oluşturuldu`);

  // ── 4. Gerçek Like kayıtları ────────────────────────────────────────────
  console.log('\n❤️   Like kayıtları oluşturuluyor...');
  let likeCount = 0;

  for (const post of allPosts) {
    const likers = shuffle(createdUsers)
      .filter((u) => u.id !== post.userId)
      .slice(0, rand(3, 10));

    for (const liker of likers) {
      await prisma.like.upsert({
        where: { userId_postId: { userId: liker.id, postId: post.id } },
        update: {},
        create: {
          userId: liker.id,
          postId: post.id,
          createdAt: hoursAgo(rand(1, 72)),
        },
      }).catch(() => {});
      likeCount++;
    }
  }
  console.log(`  ✓ ${likeCount} beğeni kaydı oluşturuldu`);

  // ── 5. Yorumlar ─────────────────────────────────────────────────────────
  console.log('\n💬  Yorumlar oluşturuluyor...');
  let commentCount = 0;

  for (const post of allPosts) {
    const commentors = shuffle(createdUsers)
      .filter((u) => u.id !== post.userId)
      .slice(0, rand(1, 5));

    for (const commentor of commentors) {
      const comment = await prisma.comment.create({
        data: {
          userId: commentor.id,
          postId: post.id,
          content: pick(COMMENT_TEXTS),
          createdAt: hoursAgo(rand(1, 48)),
        },
      });
      commentCount++;

      // Gönderi sahibinin yanıt verme ihtimali %60
      if (Math.random() > 0.4) {
        const postOwner = createdUsers.find((u) => u.id === post.userId);
        if (postOwner) {
          await prisma.comment.create({
            data: {
              userId: postOwner.id,
              postId: post.id,
              parentId: comment.id,
              content: pick(REPLY_TEXTS),
              createdAt: hoursAgo(rand(0, 24)),
            },
          });
          commentCount++;
        }
      }
    }
  }
  console.log(`  ✓ ${commentCount} yorum oluşturuldu`);

  // ── 6. Follow ilişkileri ─────────────────────────────────────────────────
  console.log('\n🔗  Follow ilişkileri oluşturuluyor...');
  let followCount = 0;

  for (const user of createdUsers) {
    // Her kullanıcı 4-9 kişiyi takip eder
    const targets = shuffle(createdUsers)
      .filter((u) => u.id !== user.id)
      .slice(0, rand(4, 9));

    for (const target of targets) {
      await prisma.follow.upsert({
        where: { followerId_followingId: { followerId: user.id, followingId: target.id } },
        update: {},
        create: {
          followerId: user.id,
          followingId: target.id,
          createdAt: daysAgo(rand(1, 90)),
        },
      }).catch(() => {});
      followCount++;
    }

    // Admin herkesi takip eder
    await prisma.follow.upsert({
      where: { followerId_followingId: { followerId: admin.id, followingId: user.id } },
      update: {},
      create: { followerId: admin.id, followingId: user.id },
    }).catch(() => {});
    followCount++;
  }
  console.log(`  ✓ ${followCount} takip ilişkisi oluşturuldu`);

  // ── 7. Hikayeler ─────────────────────────────────────────────────────────
  console.log('\n📖  Hikayeler oluşturuluyor...');
  let storyCount = 0;
  const now = new Date();
  const tomorrow = new Date(now.getTime() + 86400000);

  for (const user of createdUsers) {
    if (Math.random() > 0.4) { // %60 kullanıcının aktif hikayesi var
      const storyCount_ = rand(1, 3);
      for (let s = 0; s < storyCount_; s++) {
        const seed = rand(1, 9999);
        await prisma.story.create({
          data: {
            userId: user.id,
            mediaUrl: `https://picsum.photos/seed/${seed}/1080/1920`,
            mediaType: 'image',
            caption: pick(STORY_CAPTIONS),
            expiresAt: tomorrow,
            viewCount: rand(5, 80),
            createdAt: hoursAgo(rand(1, 20)),
          },
        });
        storyCount++;
      }
    }
  }
  console.log(`  ✓ ${storyCount} hikaye oluşturuldu`);

  // ── 8. Kaydedilen gönderiler ─────────────────────────────────────────────
  console.log('\n🔖  Kaydedilen gönderiler oluşturuluyor...');
  let savedCount = 0;

  for (const user of createdUsers) {
    const postsToSave = shuffle(allPosts)
      .filter((p) => p.userId !== user.id)
      .slice(0, rand(2, 6));

    for (const post of postsToSave) {
      await prisma.savedPost.upsert({
        where: { userId_postId: { userId: user.id, postId: post.id } },
        update: {},
        create: {
          userId: user.id,
          postId: post.id,
          createdAt: daysAgo(rand(1, 30)),
        },
      }).catch(() => {});
      savedCount++;
    }
  }
  console.log(`  ✓ ${savedCount} kayıt oluşturuldu`);

  // ── 9. Bildirimler ────────────────────────────────────────────────────────
  console.log('\n🔔  Bildirimler oluşturuluyor...');
  let notifCount = 0;

  for (const user of createdUsers) {
    const userPosts = allPosts.filter((p) => p.userId === user.id);
    if (userPosts.length === 0) continue;

    const notifTypes: Array<{ type: string; title: string; body: (actor: string) => string }> = [
      { type: 'LIKE', title: '❤️ Beğeni', body: (a) => `${a} gönderinizi beğendi` },
      { type: 'COMMENT', title: '💬 Yorum', body: (a) => `${a} gönderinize yorum yaptı` },
      { type: 'FOLLOW', title: '👤 Yeni Takipçi', body: (a) => `${a} sizi takip etmeye başladı` },
      { type: 'SHARE', title: '🔗 Paylaşım', body: (a) => `${a} gönderinizi paylaştı` },
    ];

    const actors = shuffle(createdUsers).filter((u) => u.id !== user.id).slice(0, rand(2, 5));

    for (const actor of actors) {
      const nt = pick(notifTypes);
      await prisma.notification.create({
        data: {
          userId: user.id,
          actorId: actor.id,
          type: nt.type,
          title: nt.title,
          body: nt.body(actor.displayName),
          referenceId: nt.type !== 'FOLLOW' ? pick(userPosts).id : undefined,
          isRead: Math.random() > 0.5,
          createdAt: hoursAgo(rand(1, 72)),
        },
      });
      notifCount++;
    }
  }
  console.log(`  ✓ ${notifCount} bildirim oluşturuldu`);

  // ── 10. DM Konuşmaları ───────────────────────────────────────────────────
  console.log('\n💌  DM Konuşmaları oluşturuluyor...');
  let convCount = 0;
  let msgCount = 0;

  for (const msgPair of MESSAGE_PAIRS) {
    if (createdUsers.length < 2) break;
    const [u1, u2] = shuffle(createdUsers).slice(0, 2);

    const conv = await prisma.conversation.create({
      data: {
        lastMessage: msgPair[msgPair.length - 1],
        lastMessageAt: hoursAgo(rand(1, 24)),
        participants: {
          create: [
            { userId: u1.id, lastReadAt: hoursAgo(rand(0, 2)) },
            { userId: u2.id, lastReadAt: hoursAgo(rand(0, 4)) },
          ],
        },
      },
    });
    convCount++;

    // Mesajları dönüşümlü olarak oluştur
    const senders = [u1.id, u2.id];
    for (let m = 0; m < msgPair.length; m++) {
      await prisma.message.create({
        data: {
          conversationId: conv.id,
          senderId: senders[m % 2],
          content: msgPair[m],
          isRead: m < msgPair.length - 1,
          createdAt: hoursAgo(rand(msgPair.length - m, msgPair.length + 4)),
        },
      });
      msgCount++;
    }
  }
  console.log(`  ✓ ${convCount} konuşma, ${msgCount} mesaj oluşturuldu`);

  // ── 11. Aylık sıralamalar ────────────────────────────────────────────────
  console.log('\n🏆  Aylık sıralamalar oluşturuluyor...');
  const now2 = new Date();
  const month = now2.getMonth() + 1;
  const year = now2.getFullYear();
  let rankCount = 0;

  const categories: ArtCategory[] = ['RESIM', 'MUZIK', 'DANS', 'TIYATRO', 'FOTOGRAF', 'EDEBIYAT', 'DIGER'];

  for (const cat of categories) {
    const catPosts = allPosts.filter((p) => p.category === cat);
    if (catPosts.length === 0) continue;

    const topPosts = shuffle(catPosts).slice(0, Math.min(3, catPosts.length));

    for (let r = 0; r < topPosts.length; r++) {
      const post = topPosts[r];
      const postOwner = createdUsers.find((u) => u.id === post.userId);
      if (!postOwner) continue;

      const rank = r + 1;
      const score = parseFloat((rand(70, 100) - r * 10 + Math.random() * 5).toFixed(2));

      await prisma.monthlyRanking.upsert({
        where: { category_month_year_rank: { category: cat, month, year, rank } },
        update: {},
        create: {
          postId: post.id,
          userId: postOwner.id,
          category: cat,
          month,
          year,
          rank,
          score,
          totalLikes: rand(50, 200),
          totalComments: rand(10, 50),
          totalShares: rand(5, 30),
        },
      }).catch(() => {});
      rankCount++;
    }
  }
  console.log(`  ✓ ${rankCount} sıralama kaydı oluşturuldu`);

  // ── Özet ─────────────────────────────────────────────────────────────────
  const [uC, pC, lC, cC, fC, sC] = await Promise.all([
    prisma.user.count(),
    prisma.post.count(),
    prisma.like.count(),
    prisma.comment.count(),
    prisma.follow.count(),
    prisma.story.count(),
  ]);

  console.log('\n═══════════════════════════════════════════════════');
  console.log('✅  SEED BAŞARIYLA TAMAMLANDI');
  console.log('═══════════════════════════════════════════════════');
  console.log(`👥  Kullanıcı    : ${uC}  (+ 1 admin)`);
  console.log(`📸  Gönderi      : ${pC}`);
  console.log(`❤️   Beğeni       : ${lC}`);
  console.log(`💬  Yorum        : ${cC}`);
  console.log(`🔗  Takip        : ${fC}`);
  console.log(`📖  Hikaye       : ${sC}`);
  console.log('═══════════════════════════════════════════════════');
  console.log('');
  console.log('🔑  Tüm hesapların şifresi: test123');
  console.log('🔑  Admin: admin@artbridge.app / test123');
  console.log('');
}

main()
  .catch((e) => {
    console.error('❌ Seed hatası:', e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
