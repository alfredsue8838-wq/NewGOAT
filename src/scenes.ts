import type { Copy } from './state'

// World coordinates are independent of CSS size, orientation and pixel density.
export const WIDTH = 1536
export const HEIGHT = 1024
export type Spot = [x: number, ledge: number, width: number, tilt: number, visible?: number]
export type Card = {
  area: [x: number, y: number, rx: number, ry: number]
  title: Copy
  story: Copy
}
export type Scene = {
  id: string
  place: Copy
  title: Copy
  spots: [Spot, Spot][]
  cards: Card[]
}
export const art = (scene: Scene) => `./art/${scene.id}.webp`

export const scenes: Scene[] = [
  {
    id: 'dunhuang', place: ['Dunhuang', '敦煌'], title: ['Silk Road Lights', '丝路灯火'],
    spots: [
      [[182, 699, 90, 9], [112, 193, 74, 9, .61]],
      [[597, 272, 72, -12], [422, 925, 83, -8, .62]],
      [[790, 525, 82, 14, .64], [774, 265, 74, -6]],
      [[996, 885, 91, -8, .62], [1067, 572, 76, 1]],
      [[1390, 606, 86, -4], [1241, 883, 85, 0, .64]],
    ],
    cards: [
      {
        area: [286, 552, 258, 142],
        title: ['Three Lucky Rams', '三羊开泰'],
        story: ['Why three rams? In Chinese, yáng (ram) sounds just like yáng, the warming force of spring. Three rams turn a wish for a bright new beginning into a glowing picture.',
          '为什么是三只羊？“羊”与“阳”谐音。“三阳开泰”寓意冬去春来、万象更新。灯匠把吉祥话变成三只发光的羊，送上开年好彩头。'],
      },
      {
        area: [1049, 386, 174, 113],
        title: ['Dancing in the Sky', '飞天鼓乐'],
        story: ['Look at those ribbons! Artists at the Mogao Caves made heavenly musicians seem to fly without wings. Dancers echo those painted curves with long silk streamers and drumbeats.',
          '看那飞扬的飘带！莫高窟壁画里的飞天没有翅膀，画师用衣裙和长带表现凌空飞舞的姿态。舞者踏着鼓点挥动绸带，让壁画里的乐舞活了起来。'],
      },
      {
        area: [1364, 115, 163, 115],
        title: ['Flowers of Fire', '打铁花'],
        story: ['These golden flowers are made of iron. In the folk art of dǎ tiě huā, trained performers send molten iron into the night air, where it scatters into showers of sparks.',
          '这场金色花雨来自铁水。打铁花是民间传统技艺，专业艺人将炽热的铁水击向空中，细小的火星四散开来，像千朵金花在夜空绽放。'],
      },
    ],
  },
  {
    id: 'guangzhou', place: ['Guangzhou', '广州'], title: ['Blooms & Lion Dances', '花街醒狮'],
    spots: [
      [[160, 202, 76, 10], [108, 784, 85, -14]],
      [[374, 797, 92, 8, .63], [506, 257, 72, 11, .6]],
      [[731, 412, 67, 0], [757, 814, 85, -9, .63]],
      [[1010, 710, 80, 14, .61], [971, 472, 68, -3]],
      [[1335, 499, 82, -10, .65], [1465, 680, 83, 7]],
    ],
    cards: [
      {
        area: [408, 349, 166, 123],
        title: ['The Waking Lion', '岭南醒狮'],
        story: ['A blink, a head tilt, a leap! Two dancers share one southern lion costume. The front dancer works the eyes and mouth while the partner follows the beat to bring the body to life.',
          '眨眼、歪头、腾跃！一头醒狮由两人配合演绎。前面的舞者操控狮头的眼睛和嘴巴，后面的舞者跟着锣鼓默契走步，让整头狮子活灵活现。'],
      },
      {
        area: [1339, 161, 154, 131],
        title: ['Peach Blossom Wishes', '花街桃花'],
        story: ['In Guangzhou, a New Year flower market stroll is called “walking the flower street.” Locals bring home peach branches in bud, hoping for romance and good fortune as the flowers open.',
          '在广州，春节前逛迎春花市叫“行花街”。越秀西湖花市素有“百年花市”之誉。人们挑一枝含苞的桃花带回家，盼花开时迎来好人缘和好运气。'],
      },
      {
        area: [1269, 801, 154, 100],
        title: ['Golden Luck', '年桔大吉'],
        story: ['In Cantonese, the words for tangerine and good luck sound alike. A tree heavy with golden fruit at the front door offers a cheerful, wordless New Year greeting.',
          '粤语里，“桔”和“吉”同音。过年时家门口摆上一盆挂满金色果实的年桔，客人一到，就收到一句无声的“大吉大利”。'],
      },
    ],
  },
  {
    id: 'nanchang', place: ['Nanchang', '南昌'], title: ['A Night in Tang Times', '滕阁唐风'],
    spots: [
      [[175, 593, 85, 10, .64], [153, 863, 80, -14]],
      [[475, 312, 75, -13], [427, 648, 71, -7, .63]],
      [[734, 348, 68, 0], [687, 446, 66, -5, .62]],
      [[1108, 601, 83, -9, .65], [998, 372, 72, -3]],
      [[1345, 358, 77, -7], [1366, 896, 82, 8, .63]],
    ],
    cards: [
      {
        area: [1010, 152, 211, 115],
        title: ['Prince Teng’s Pavilion', '滕王阁'],
        story: ['This riverside pavilion was first built in 653. Tang poet Wang Bo made it famous with his image of a lone wild duck flying beside sunset clouds, above water as vast as the sky.',
          '滕王阁始建于唐永徽四年（653 年）。王勃在《滕王阁序》中写下“落霞与孤鹜齐飞，秋水共长天一色”，让赣江畔的这座名楼流传千年。'],
      },
      {
        area: [552, 527, 185, 97],
        title: ['A Hanfu Parade', '汉服巡游'],
        story: ['See the high waists and floating scarves? These looks draw on Tang dynasty fashion. At the New Year fair, visitors dress up and join the procession alongside performers.',
          '高高系起的裙腰、肩上飘动的披帛，都能在唐代绘画中找到灵感。新春市集里，游客穿上汉服加入巡游，自己也成了风景的一部分。'],
      },
      {
        area: [715, 763, 126, 122],
        title: ['A Gift from the Host', '新春银票'],
        story: ['Costumed hosts hand out play money called “silver notes” during surprise encounters. It’s a modern game at the Tang-themed market. China’s early circulating paper money came later, in the Song dynasty.',
          '唐风市集里的古装角色会突然现身，给游客派送道具“银票”。这是现代游园互动。中国早期流通的纸币“交子”出现在唐代之后的宋代。'],
      },
    ],
  },
  {
    id: 'taiyuan', place: ['Taiyuan', '太原'], title: ['Temple Fair Revelry', '庙会社火'],
    spots: [
      [[142, 579, 75, 12, .62], [163, 365, 70, 0]],
      [[382, 817, 84, -12, .63], [435, 939, 84, 3]],
      [[751, 399, 73, -3], [784, 872, 72, 9, .61]],
      [[1036, 326, 74, 3, .64], [1034, 851, 79, -13]],
      [[1418, 398, 70, 8], [1426, 754, 81, 4, .63]],
    ],
    cards: [
      {
        area: [530, 326, 233, 157],
        title: ['A Parade in the Air', '清徐背棍'],
        story: ['In Qingxu’s bèigùn performances, adults carry frames on their backs that support young performers high overhead. With every step to the drums, a scene from a folktale travels through the crowd.',
          '清徐背棍是山西社火中的特色表演。成年人背起特制的架子，托起扮成戏曲人物的小演员。随着鼓点迈步，一个个民间故事就在观众头顶巡游。'],
      },
      {
        area: [1100, 533, 143, 132],
        title: ['Sailing on Land', '划旱船'],
        story: ['Where’s the water? A dancer wears a lightweight boat around the waist. Quick little steps and a swaying hull make it look like the boat is riding waves on dry ground.',
          '没有水，也能划船！舞者把轻巧的彩船道具系在腰间，用细密的碎步和摇摆的身姿模拟水波起伏，在平地上“乘风破浪”。'],
      },
      {
        area: [186, 735, 168, 87],
        title: ['Luck in Paper', '迎春剪纸'],
        story: ['A few snips through folded red paper reveal a symmetrical flower when it opens. Families paste these delicate “window flowers” on glass to welcome the New Year.',
          '红纸折叠几次，剪出花纹，再展开就能看到左右对称的图案。人们把这些玲珑剔透的“窗花”贴上玻璃，让年味透过窗户。'],
      },
    ],
  },
  {
    id: 'supernight', place: ['Supernight', 'Supernight'], title: ['Gala Spectacular', '春晚舞台'],
    spots: [
      [[207, 613, 78, 6, .62], [106, 376, 70, -1]],
      [[451, 737, 77, -12], [426, 375, 69, -9, .63]],
      [[755, 751, 77, 2, .63], [705, 882, 80, -2]],
      [[1098, 376, 69, 12, .65], [1088, 855, 80, -10]],
      [[1396, 721, 79, -6], [1446, 361, 68, 0, .64]],
    ],
    cards: [
      {
        area: [778, 195, 310, 95],
        title: ['A Digital Dragon', '光影巨龙'],
        story: ['The dragon is linked to rain and good fortune in Chinese tradition. A giant LED wall lets stage designers send one soaring over the dancers and change the scenery in a heartbeat.',
          '在中国传统文化中，龙与雨水、祥瑞相连。舞台上的巨型 LED 屏让金龙腾空而起，山水云海也能在一瞬间变换。'],
      },
      {
        area: [565, 444, 117, 95],
        title: ['Flowers in Motion', '团花扇舞'],
        story: ['One silk fan makes a petal. A whole line of dancers opening their fans in sequence makes a flower bloom. The gala’s overhead cameras show patterns that are hard to spot from the front.',
          '一把绸扇像一片花瓣。舞者依次开扇，便能让一朵花在舞台上绽放。春晚的俯拍镜头让屏幕前的观众也能看清队形里的巧思。'],
      },
      {
        area: [1376, 438, 150, 70],
        title: ['Strings Across Time', '琵琶新声'],
        story: ['The pear-shaped pipa has four strings. Players roll their fingers in quick succession to make a single note shimmer. On the gala stage, that sound can mingle with electric guitar and synths.',
          '琵琶有四根弦，琴身形似半只梨。演奏者用轮指让琴音连绵不绝。春晚舞台上，这样的传统音色也能与电吉他、合成器碰撞出新旋律。'],
      },
    ],
  },
]

export function chooseSpots(scene: Scene, mask: number) {
  return scene.spots.map((pair, i) => pair[(mask >> i) & 1])
}
