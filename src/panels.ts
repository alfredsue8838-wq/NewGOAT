import { asset } from './assets'
import { art, scenes, type Scene } from './scenes'
import { save, t, loc, collected } from './state'
import { formatTime } from './game'
import { circle, icon, item, kid, primary, soundButton, stars } from './ui'
import { shine, type Search } from './search'

export function sceneList() {
  return `<div class="scene-list">${scenes
    .map((s, i) => {
      const rec = save.records[i]
      return `<button data-act="scene" data-id="${i}" class="scene-pick">
      <img src="${art(s)}" alt="" />
      <span class="scene-no">0${i + 1}</span>
      ${rec.best ? `<span class="best">${icon('Trophy')} ${formatTime(rec.best)}</span>` : ''}
      <div class="scene-info"><strong>${loc(s.place)}</strong><small>${loc(s.title)}</small>
        <div class="progress">${stars(rec.stars)} <span>${item('cards')} ${rec.cards.length}/3</span></div>
      </div>
      ${icon('ChevronRight')}
    </button>`
    })
    .join('')}</div>`
}

// Use the illustration at the exact discovery point for each collected postcard.
export function detailImage(scene: Scene, index: number) {
  const [x, y, rx] = scene.cards[index].area
  const w = Math.min(680, Math.max(464, rx * 2.55))
  const h = w * 0.57
  const x0 = Math.max(0, Math.min(1536 - w, x - w / 2))
  const y0 = Math.max(0, Math.min(1024 - h, y - h / 2))
  return `<img src="${art(scene)}" alt="" style="width:${153600 / w}%;left:${(-100 * x0) / w}%;top:${(-100 * y0) / h}%">`
}

export function album() {
  return `<div class="collection">
    <div class="summary">${item('cards')} ${collected()} / 15</div>
    ${scenes
      .map(
        (scene, i) => `<section>
      <h3>${loc(scene.place)} <small>${save.records[i].cards.length}/3</small></h3>
      <div class="shelf">${scene.cards
        .map((card, j) => {
          const open = save.records[i].cards.includes(j)
          return `<button class="mini-card ${open ? 'open' : 'closed'}" data-act="${open ? 'reread' : 'clue'}" data-id="${i * 3 + j}">
          <span class="crop">${detailImage(scene, j)}${open ? '' : icon('LockKeyhole')}</span>
          <span>${open ? loc(card.title) : t('Clue', '查看线索') + ' ' + (j + 1)}</span>
        </button>`
        })
        .join('')}</div>
    </section>`,
      )
      .join('')}
  </div>`
}

export function howTo(start: boolean) {
  const touch = navigator.maxTouchPoints > 0
  return `<div class="instructions">
    <div>${kid()}<p>${t('Tap all <b>5 white goats</b> before the <b>30 seconds</b> run out.', '在 <b>30 秒</b>内，点出藏在画面里的 <b>5 只白色小羊</b>。')}</p></div>
    <div><span class="example">${item('cards')}${shine}</span><p>${t('Tap the sparkles to collect <b>3 culture cards</b>. Each adds <b>10 seconds</b>. Reading pauses time.', '点击闪光处收集 <b>3 张文化卡</b>。每张卡<b>加时 10 秒</b>，阅读时暂停计时。')}</p></div>
    <div><span class="example gesture">${icon(touch ? 'Hand' : 'Move')}</span><p>
      ${
        touch
          ? t('Drag to explore. Pinch to zoom in and out.', '拖动画面寻找小羊，双指捏合或张开可缩放。')
          : t(
              'Drag to explore. Scroll to zoom. Or use arrow keys and Enter.',
              '拖动探索，滚轮缩放。也可用方向键移动，回车键选择。',
            )
      }</p></div>
    <div>${item('hint')}<p>${t('Stuck? Use a <b>hint</b>. For three stars, find all three cards and finish without hints.', '找不到时可以用<b>提示</b>。集齐三张卡且不用提示通关，就能拿到三星。')}</p></div>
  </div>${primary(start ? 'start' : 'back', start ? t("Let's go!", '出发！') : t('Got it', '知道啦'), start ? 'Play' : 'Check')}`
}

export function pauseView(game: Search) {
  return `<div class="paused">
    <div class="pause-scene" style="background-image:url(${art(scenes[game.index])})">
      <h3>${loc(scenes[game.index].place)}</h3><p>${loc(scenes[game.index].title)}</p>
    </div>
    ${primary('resume', t('Resume', '继续游戏'), 'Play')}
    <div class="small-actions">
      ${circle('home', t('Home', '首页'), icon('Home'))}
      ${circle('retry', t('Restart', '重新开始'), icon('RotateCcw'))}
      ${soundButton()}
      ${circle('help', t('How to play', '玩法说明'), '?')}
    </div>
  </div>`
}

export function storyView(index: number, id: number, context: 'play' | 'album' | 'clue') {
  const s = scenes[index]
  const card = s.cards[id]
  return `<div class="story">
    <figure class="crop">${detailImage(s, id)}</figure>
    <div class="story-label">${icon('MapPin')} ${loc(s.place)}
      ${context === 'play' ? `<b>${item('clock')} +10s</b>` : ''}
    </div>
    <h3>${loc(card.title)}</h3>
    <p>${context === 'clue' ? t('Find the sparkle on this part of the scene to unlock the card.', '在场景里找到上图中的闪光处，即可解锁这张卡片。') : loc(card.story)}</p>
    ${
      context === 'clue'
        ? `<button class="primary" data-act="scene" data-id="${index}">${icon('Play')}${t('Play scene', '前往场景')}</button>`
        : context === 'play'
          ? primary('resume', t('Keep looking', '继续寻找'), 'Play')
          : primary('album', t('Back to album', '返回图鉴'), 'ChevronLeft')
    }
  </div>`
}

export function scoreView(game: Search) {
  const r = game.round
  const win = r.phase === 'won'
  const n = game.index
  const last = n === scenes.length - 1 || game.completedTour
  const complete = save.records.every((r) => r.stars)
  const place = scenes[n]
  return `<div class="results">
    ${game.challenge ? `<p class="goal">${win && Math.ceil(r.elapsed / 100) * 100 < game.challenge ? t('Challenge won!', '挑战成功！') : t('Time to beat', '挑战目标') + ' ' + formatTime(game.challenge)}</p>` : ''}
    <h3>${loc(place.place)} · ${loc(place.title)}</h3>
    ${win ? stars(r.stars) : `<div class="late">${item('clock')}</div>`}
    <div class="numbers">
      <span>${kid()} ${r.goats.size}/5</span>
      <span>${item('cards')} ${r.cards.size}/3</span>
      <span>${item('clock')} ${formatTime(r.elapsed)}</span>
    </div>
    <p>${
      win
        ? game.newBest
          ? icon('Trophy') + ' ' + t('Personal best!', '个人新纪录！')
          : t('Best time', '最佳用时') + ' ' + formatTime(save.records[n].best)
        : t('Try a sparkling spot for 10 extra seconds.', '点击闪光处，每张卡片都能加时 10 秒。')
    }</p>
    ${
      win
        ? `<div class="star-notes">
      ${[t('Find 5 goats', '找齐 5 只羊'), t('Get 3 cards', '集齐 3 张卡'), t('No hints', '不用提示')]
        .map(
          (line, i) =>
            `<span class="${(i === 1 && r.cards.size < 3) || (i === 2 && r.hints) ? 'unmet' : ''}">${item('star')}${line}</span>`,
        )
        .join('')}
    </div>`
        : ''
    }
    ${win ? (last ? primary(complete ? 'tour' : 'next', complete ? t('Tour complete!', '旅程完成！') : t('Keep exploring', '继续探索'), 'ArrowRight') : primary('next', t('Next scene', '下一关'), 'ArrowRight')) : primary('retry', t('Try again', '再试一次'), 'RotateCcw')}
    <div class="minor">
      <button data-act="home">${icon('Home')}${t('Home', '首页')}</button>
      ${win ? `<button data-act="retry">${icon('RotateCcw')}${t('Replay', '重玩')}</button>` : `<button data-act="scenes">${item('map')}${t('Scenes', '选关')}</button>`}
      <button data-act="share">${icon('Share2')}${t('Share', '分享')}</button>
    </div>
  </div>`
}

export function tourView() {
  const count = save.records.reduce((n, r) => n + r.stars, 0)
  return `<div class="results tour">
    <img class="tour-goat" src="${asset('art/scout.webp')}" alt="">
    <h3>${t('25 goats found across 5 celebrations!', '五场庆典，25 只小羊全部找到！')}</h3>
    <div class="numbers"><span>${item('star')}${count}/15</span><span>${item('cards')}${collected()}/15</span></div>
    ${primary('share', t('Share tour', '分享旅程'), 'Share2')}
    <div class="minor">
      <button data-act="home">${icon('Home')}${t('Home', '首页')}</button>
      <button data-act="scenes">${item('map')}${t('Scenes', '选关')}</button>
      <button data-act="album">${item('album')}${t('Album', '图鉴')}</button>
    </div>
  </div>`
}
