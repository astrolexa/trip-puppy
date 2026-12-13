import { PrismaClient } from '@prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';
import { Pool } from 'pg';
import bcrypt from 'bcryptjs';

const connectionString = process.env.DATABASE_URL || 'postgresql://postgres:postgres@localhost:5432/trippuppy?schema=public';
const pool = new Pool({ connectionString });
const adapter = new PrismaPg(pool);
const prisma = new PrismaClient({ adapter });


async function main() {
  console.log('Start seeding...');

  // 1. Seed users. Passwords never live in the repo:
  //    SEED_USERS="alice:secret1,bob:secret2" creates editors;
  //    the read-only "demo" account uses DEMO_PASSWORD (default shown on the login page).
  const accounts = (process.env.SEED_USERS ?? '')
    .split(',')
    .map(pair => pair.trim().split(':'))
    .filter(([name, pw]) => name && pw);
  accounts.push(['demo', process.env.DEMO_PASSWORD ?? 'demo1234']);

  for (const [username, password] of accounts) {
    const passwordHash = await bcrypt.hash(password, 10);
    await prisma.user.upsert({
      where: { username },
      update: { passwordHash },
      create: { username, passwordHash },
    });
  }

  console.log(`Seeded users: ${accounts.map(([name]) => name).join(', ')}`);

  // 2. Seed Trip only if not already seeded
  const existingTrips = await prisma.trip.findMany();
  if (existingTrips.some(t => t.title.includes('荷蘭芬蘭') || t.title.includes('TripPuppy'))) {
    console.log('Trip already seeded. Skipping itinerary seeding to preserve user updates.');
    return;
  }

  // 3. Seed Trip
  const trip = await prisma.trip.create({
    data: {
      title: '2026 荷蘭芬蘭冬日探索之旅',
      coverImage: 'https://discoveredtravel.com.tw/images/2400-IkMcU4Zvsa89uvMejLypiafGWs555U2WoEu2AYrS.webp',
      summary: '2026/12 荷蘭 4 天 + 芬蘭 11 天的冬日極光之旅。包含阿姆斯特丹運河、小孩堤防、羅瓦涅米聖誕老人村、極地破冰船、薩米文化體驗以及赫爾辛基跨年。由 vada 和 fang 共同編輯。',
      startDate: new Date('2026-12-19'),
      endDate: new Date('2027-01-03'),
    },
  });

  console.log(`Seeded Trip: ${trip.title} (${trip.id})`);

  // Itinerary details
  const itineraryData = [
    {
      dayNumber: 1,
      date: new Date('2026-12-19'),
      activities: [
        {
          time: '23:00',
          title: '搭乘阿聯酋航空前往阿姆斯特丹',
          locationName: '桃園國際機場 (TPE) ➔ 阿姆斯特丹史基浦機場 (AMS)',
          description: '航班資訊：EK367 TPE-DXB (23:00-05:05) + EK147 DXB-AMS (08:00-12:45+1)。開始我們的 2026 冬季極光大冒險！',
          bookingTag: '已訂位',
          bookingUrl: 'https://www.emirates.com/',
        },
      ],
    },
    {
      dayNumber: 2,
      date: new Date('2026-12-20'),
      activities: [
        {
          time: '13:00',
          title: '抵達阿姆斯特丹與冬日市區漫遊',
          locationName: 'Amsterdam Central Station',
          description: '出關後前往市區飯店 Check-in，隨後漫步運河區、造訪水壩廣場，體驗歐洲冬日聖誕市集氣氛與美麗點燈。',
          bookingTag: '須尋找',
          bookingUrl: '',
        },
      ],
    },
    {
      dayNumber: 3,
      date: new Date('2026-12-21'),
      activities: [
        {
          time: '09:00',
          title: '鹿特丹、小孩堤防與海牙一日遊',
          locationName: 'Kinderdijk Windmills',
          description: '參觀世界文化遺產小孩堤防風車群，探訪鹿特丹經典前衛建築（方塊屋、拱廊市場），傍晚拜訪海牙。',
          bookingTag: '須尋找',
          bookingUrl: 'https://www.getyourguide.com/rotterdam-l56/from-amsterdam-rotterdam-the-hague-kinderdijk-tour-t402804/',
        },
      ],
    },
    {
      dayNumber: 4,
      date: new Date('2026-12-22'),
      activities: [
        {
          time: '10:00',
          title: '近郊童話小鎮（羊角村）一日遊',
          locationName: 'Giethoorn',
          description: '搭乘火車與巴士前往有「綠色威尼斯」之稱的羊角村。冬天遊客較少，可以搭船欣賞寧靜的運河與蓋著白雪的蘆葦屋頂小屋。',
          bookingTag: '須尋找',
          bookingUrl: 'https://www.kkday.com/zh-tw/product/19448',
        },
      ],
    },
    {
      dayNumber: 5,
      date: new Date('2026-12-23'),
      activities: [
        {
          time: '12:20 - 16:15',
          title: '搭乘荷蘭航空飛往羅瓦涅米 (RVN)',
          locationName: 'Amsterdam Schiphol Airport (AMS) ➔ Rovaniemi Airport (RVN)',
          description: '航班資訊：KL1175 AMS-HEL (12:20-15:50) 轉接 AY1413 HEL-RVN (17:40-19:00) 或直飛班機。抵達聖誕老人的故鄉拉普蘭，入住當地小木屋。',
          bookingTag: '已訂位',
          bookingUrl: 'https://www.klm.com/',
        },
      ],
    },
    {
      dayNumber: 6,
      date: new Date('2026-12-24'),
      activities: [
        {
          time: '10:00',
          title: '聖誕老人村與跨越北極圈線',
          locationName: 'Santa Claus Village, Rovaniemi',
          description: '拜訪聖誕老人辦公室與他本人合照、在北極圈郵局寄送蓋有專屬郵戳的明信片，並在地上橫跨北極圈緯度線拍照留念！',
          bookingTag: '已訂位',
          bookingUrl: '',
        },
        {
          time: '19:00',
          title: '聖誕夜馴鹿雪橇極光之旅',
          locationName: 'Santa Claus Village',
          description: '聖誕夜特別行程！在寂靜的白色森林中乘坐由馴鹿拉動的雪橇，並在森林篝火旁享用熱飲，尋找天空中的北極光。',
          bookingTag: '尚須訂位',
          bookingUrl: 'https://www.getyourguide.com/rovaniemi-l2621/rovaniemi-reindeer-sleigh-ride-with-aurora-hunting-t428236/',
        },
      ],
    },
    {
      dayNumber: 7,
      date: new Date('2026-12-25'),
      activities: [
        {
          time: '08:00 - 14:00',
          title: 'Polar Explorer 極地探險號破冰船體驗',
          locationName: 'Axelsvik Port (Sweden)',
          description: '從羅瓦涅米搭乘接駁車前往瑞典港口，搭乘極地探險號破冰船。感受船隻撞擊厚重冰層的震撼，並穿上特製保暖浮水衣，在結冰的波羅的海中體驗冰海漂浮！',
          bookingTag: '已訂位',
          bookingUrl: 'https://www.getyourguide.com/rovaniemi-l2621/rovaniemi-polar-explorer-icebreaker-cruise-with-floating-t394110/',
        },
        {
          time: '18:00',
          title: '北極冰雪飯店晚餐與雪冰體驗',
          locationName: 'Arctic SnowHotel & Glass Igloos',
          description: '入住或參觀完全用冰雪建造的 Arctic SnowHotel。在四周皆是厚冰牆壁的冰餐廳內享用極地晚餐，餐後參觀冰酒吧與雪桑拿。',
          bookingTag: '已訂位',
          bookingUrl: 'https://arcticsnowhotel.fi/',
        },
      ],
    },
    {
      dayNumber: 8,
      date: new Date('2026-12-26'),
      activities: [
        {
          time: '09:00 - 15:00',
          title: 'Riisitunturi 國家公園冬日雪鞋徒步健行',
          locationName: 'Riisitunturi National Park',
          description: '前往健行聖地 Riisitunturi，穿上雪鞋深入被厚雪覆蓋、宛如白色巨怪的「雪怪樹」森林 (Tykkylumi)，欣賞與拍照絕美的極地雪白世界。',
          bookingTag: '已付款',
          bookingUrl: 'https://www.kkday.com/zh-tw/product/129754',
        },
        {
          time: '20:00',
          title: '專業極光獵人巴士之旅 (第 1 晚)',
          locationName: 'Rovaniemi Wilderness',
          description: '跟隨專業極光導遊，搭乘巴士深入遠離城市光害的極北荒野，實時觀測衛星雲圖與極光指數，尋找神秘的北極光。',
          bookingTag: '尚須訂位',
          bookingUrl: 'https://www.getyourguide.com/rovaniemi-l2621/rovaniemi-lapland-northern-lights-tour-with-barbecue-t66975/',
        },
      ],
    },
    {
      dayNumber: 9,
      date: new Date('2026-12-27'),
      activities: [
        {
          time: '10:00',
          title: '黃金哈士奇自駕雪橇體驗',
          locationName: 'Rovaniemi Husky Farm',
          description: '前往哈士奇牧場，體驗親自駕駛 5-6 隻哈士奇拉動的雪橇奔馳在拉普蘭森林與結冰湖面上！活動後可與可愛的哈士奇合照並聽牧場主人分享故事。',
          bookingTag: '已訂位',
          bookingUrl: 'https://www.kkday.com/zh-tw/product/122026',
        },
        {
          time: '14:30',
          title: '極地博物館與科學中心避寒巡禮',
          locationName: 'Arktikum, Rovaniemi',
          description: '造訪玻璃長廊設計的 Arktikum 博物館，了解北極圈的自然生態、原住民薩米人的歷史，並在溫暖的館內休息。',
          bookingTag: '已付款',
          bookingUrl: 'https://www.arktikum.fi/',
        },
        {
          time: '20:00',
          title: '第二晚北極光獵人追尋之旅',
          locationName: 'Rovaniemi Wilderness',
          description: '第二晚的追光行程，前往與第一晚不同的方向，提升看到絢麗極光的機率。',
          bookingTag: '尚須訂位',
          bookingUrl: '',
        },
      ],
    },
    {
      dayNumber: 10,
      date: new Date('2026-12-28'),
      activities: [
        {
          time: '11:27 - 15:50',
          title: '搭乘 Matkahuolto 巴士前往北部小鎮伊瓦洛 (Ivalo)',
          locationName: 'Rovaniemi Bus Station ➔ Ivalo Bus Station',
          description: '搭乘芬蘭長途巴士，沿途欣賞拉普蘭絕美的冬日雪景，向更北方的極光小鎮伊瓦洛前進。',
          bookingTag: '已訂位',
          bookingUrl: 'https://www.matkahuolto.fi/en',
        },
        {
          time: '20:00',
          title: '伊瓦洛極光小巴追光之旅',
          locationName: 'Ivalo',
          description: '由當地的極光專家開車，深入伊瓦洛與沙里仙卡周邊無光害的林道，並在雪地營火旁取暖享用小點心與熱莓果汁。',
          bookingTag: '尚須訂位',
          bookingUrl: 'https://www.getyourguide.com/ivalo-l90001/from-sariselkaivalo-northern-lights-safari-t394200/',
        },
      ],
    },
    {
      dayNumber: 11,
      date: new Date('2026-12-29'),
      activities: [
        {
          time: '10:00 - 15:00',
          title: '伊納里薩米文化一日遊',
          locationName: 'Siida Museum, Inari',
          description: '搭乘接駁前往伊納里，造訪芬蘭最著名的 Siida 薩米博物館（展示薩米人歷史與極地動植物生態）與 Sajos 薩米文化中心。',
          bookingTag: '已付款',
          bookingUrl: 'https://www.siida.fi/',
        },
        {
          time: '18:00',
          title: '伊納里湖畔馴鹿雪橇極光晚餐之旅',
          locationName: 'Lake Inari, Inari',
          description: '在被冰封的巨湖伊納里湖畔，乘坐由馴鹿拉動的木雪橇，躺在厚毛皮上仰望繁星與極光，隨後在圓頂帳篷 Kota 內享用篝火晚餐。',
          bookingTag: '已訂位',
          bookingUrl: 'https://www.kkday.com/zh-tw/product/128329',
        },
      ],
    },
    {
      dayNumber: 12,
      date: new Date('2026-12-30'),
      activities: [
        {
          time: '10:00 - 13:00',
          title: '伊瓦洛冰釣與馴鹿午餐體驗',
          locationName: 'Lake Inari',
          description: '跟隨嚮導乘坐雪上摩托車雪橇前往結冰湖心，動手使用冰鑽在厚冰上鑽洞、放下魚線體驗芬蘭傳統冰釣，並在雪地篝火旁享用馴鹿肉熱湯午餐。',
          bookingTag: '已訂位',
          bookingUrl: 'https://www.getyourguide.com/ivalo-l90001/ivalo-ice-fishing-experience-with-reindeer-lunch-t452819/',
        },
        {
          time: '18:35 - 20:05',
          title: '搭乘芬蘭航空飛往首都赫爾辛基 (HEL)',
          locationName: 'Ivalo Airport (IVL) ➔ Helsinki Airport (HEL)',
          description: '航班資訊：AY606 IVL-HEL (18:35-20:05)。告別寒冷的北極圈拉普蘭，抵達芬蘭南部的設計之都赫爾辛基。',
          bookingTag: '已訂位',
          bookingUrl: 'https://www.finnair.com/',
        },
      ],
    },
    {
      dayNumber: 13,
      date: new Date('2026-12-31'),
      activities: [
        {
          time: '10:00',
          title: '赫爾辛基市區設計與建築巡禮',
          locationName: 'Helsinki Cathedral',
          description: '漫步參觀參議院廣場與著名的白教堂、整顆岩石鑿成的岩石教堂、以及擁有極簡木質外觀的頌歌中央圖書館 (Oodi)。',
          bookingTag: '須尋找',
          bookingUrl: '',
        },
        {
          time: '21:00',
          title: 'Kansalaistori 廣場新年前夕官方跨年晚會與煙火',
          locationName: 'Kansalaistori Square, Helsinki',
          description: '加入當地市民的跨年行列！欣賞芬蘭樂團與歌手的現場演出，並在午夜 24:00 一起倒數，迎接璀璨的跨年煙火，慶祝 2027 年的到來！',
          bookingTag: '已訂位',
          bookingUrl: '',
        },
      ],
    },
    {
      dayNumber: 14,
      date: new Date('2027-01-01'),
      activities: [
        {
          time: '14:00',
          title: 'Löyly 傳統芬蘭浴與波羅的海冰泳體驗',
          locationName: 'Löyly Helsinki',
          description: '新年第一天！在由美麗木建築打造的 Löyly 桑拿會館，體驗傳統的柴燒桑拿與神秘的煙燻桑拿。蒸得全身發熱後，順著梯子直接跳進結冰的波羅的海進行「冰泳」，體驗極致的芬蘭生活藝術！',
          bookingTag: '已訂位',
          bookingUrl: 'https://www.loylyhelsinki.fi/',
        },
      ],
    },
    {
      dayNumber: 15,
      date: new Date('2027-01-02'),
      activities: [
        {
          time: '14:00',
          title: '前往赫爾辛基機場搭機返台',
          locationName: 'Helsinki Airport (HEL) ➔ 桃園國際機場 (TPE)',
          description: '航班資訊：EK126 HEL-DXB (14:00-22:50) 轉接 EK366 DXB-TPE (04:35-16:40+1)。帶著滿滿的極光與雪景回憶踏上歸途。',
          bookingTag: '已訂位',
          bookingUrl: 'https://www.emirates.com/',
        },
      ],
    },
    {
      dayNumber: 16,
      date: new Date('2027-01-03'),
      activities: [
        {
          time: '16:40',
          title: '抵達桃園國際機場，順利返家',
          locationName: 'Taiwan Taoyuan International Airport (TPE)',
          description: '下午 16:40 降落桃園機場，提取行李後返家，結束這趟精彩溫馨的 16 日荷蘭芬蘭冬季探索之旅！',
          bookingTag: '已訂位',
          bookingUrl: '',
        },
      ],
    },
  ];

  for (const dayData of itineraryData) {
    const day = await prisma.itineraryDay.create({
      data: {
        tripId: trip.id,
        dayNumber: dayData.dayNumber,
        date: dayData.date,
      },
    });

    for (let i = 0; i < dayData.activities.length; i++) {
      const act = dayData.activities[i];
      await prisma.activity.create({
        data: {
          dayId: day.id,
          time: act.time,
          title: act.title,
          locationName: act.locationName,
          description: act.description,
          bookingTag: act.bookingTag,
          bookingUrl: act.bookingUrl,
          sequence: i,
        },
      });
    }
  }

  console.log('Seeding itinerary completed successfully!');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
