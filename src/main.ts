import './style.css'
import { icon, item, primary, circle, soundButton } from './ui'
import { t, save, persist } from './state'

const page = document.querySelector<HTMLElement>('#page')!
const overlay = document.querySelector<HTMLElement>('#overlay')!
const toast = document.querySelector<HTMLElement>('#toast')!

function language() {
  return `<div class="lang-area">
    <button class="glass lang" data-act="language" aria-expanded="false" aria-label="${t('Language','语言')}">
      ${icon('Globe')}${t('EN','中文')}${icon('ChevronDown')}
    </button>
    <div class="lang-menu" hidden>${['en','zh'].map((lang,i) =>
      `<button lang="${lang}" data-act="${lang}" aria-pressed="${lang === save.lang}">${i ? '简体中文' : 'English'}${lang === save.lang ? icon('Check') : ''}</button>`
    ).join('')}</div>
  </div>`
}

function localize() {
  document.documentElement.lang = save.lang
  document.title = t('Find the Hidden GOAT!', '快来找找小羊！')
}

function home() {
  clean()
  audio.music("home")
  animate("home",document.querySelector("#atmosphere")!)
  overlay.replaceChildren()
  page.inert = false
  page.innerHTML = `<header class="toolbar">
    ${language()}${soundButton()}${circle('help', t('How to play', '玩法说明'), '?')}
    </header>
    <div class="home">
      <h1 class="brand">
        <button class="scout" data-act="scout" aria-label="${t('Say hi to the goat', '和小羊打个招呼')}"><img src="./art/scout.webp" alt="" /></button>
        <img class="logo" src="./art/title-${save.lang}.webp" alt="${document.title}" />
      </h1>
      <nav class="main-actions">
        ${primary('play', t('Play','开始游戏'), 'Play')}
        <div class="menu-row">
          <button class="glass" data-act="scenes">${item('map')}${t('Scenes','场景')}</button>
          <button class="glass" data-act="album">${item('album')}${t('Album','图鉴')}</button>
        </div>
      </nav>
    </div>`
}

function toggleLanguage(open?: boolean) {
  const menu = document.querySelector<HTMLElement>('.lang-menu')
  if (!menu) return
  menu.hidden = !(open ?? menu.hidden)
  document.querySelector('.lang')!.setAttribute('aria-expanded', String(!menu.hidden))
}

import './search.css'
import './panels.css'
import { audio } from './audio'
import { animate, burst } from './fx'
import { loc, next, collected } from './state'
import { scenes, art } from './scenes'
import { Search } from './search'
import { album, howTo, pauseView, sceneList, scoreView, storyView, tourView } from './panels'

let game: Search | undefined
let active = ''
let back: (()=>void) | undefined
let selected = 0
let loadToken = 0
let popTimeout = 0
let panelScroll = 0
let fromResult = false
let returnFocus: HTMLElement | null = null

function note(msg: string, duration=1900) {
  clearTimeout(popTimeout)
  toast.textContent = msg
  popTimeout = window.setTimeout(()=>toast.textContent='',duration)
}
function clean() {
  loadToken++
  game?.destroy()
  game = undefined
  active = ''
  back = undefined
  fromResult = false
  audio.duck(false)
  note('')
}
function dismiss() {
  active = ''
  back = undefined
  page.inert = false
  overlay.replaceChildren()
  if (returnFocus?.isConnected) returnFocus.focus({preventScroll:true})
  returnFocus = null
}
function modal(name:string,title:string,body:string,close?:()=>void) {
  note('')
  if (!page.inert) returnFocus = document.activeElement as HTMLElement
  page.inert = true
  active = name
  back = close
  overlay.innerHTML = `<section tabindex="-1" class="panel ${name}" role="dialog" aria-modal="true" aria-labelledby="heading">
    <header class="panel-head"><h2 id="heading">${title}</h2>
      ${close?circle('back',t('Close','关闭'),icon('X')):''}
    </header>
    <div class="panel-body">${body}</div>
  </section>`
  overlay.querySelector<HTMLElement>('.panel')!.focus({preventScroll:true})
}

function resume() {
  if (!game) return
  dismiss()
  if (game.round.phase === 'ready') {
    save.taught = true
    persist()
    audio.cue('start')
    if (game.view.camera.w < game.view.camera.h) note(t('↔  Drag to explore','↔  左右拖动探索场景'),1700)
  }
  game.resume()
  if (document.hidden) pause()
}
function pause() {
  if (!game) return
  if (game.round.phase==='search' && !game.pause()) return
  if (game.round.phase!=='pause') return
  modal('pause',t('Paused','已暂停'),pauseView(game),resume)
}
function help(start=false) {
  const close = start ? home : game ? pause : dismiss
  modal('help-view',t('How to play','玩法说明'),howTo(start),close)
}
function showAlbum(restore=false) {
  const prev = active
  if (!restore) { panelScroll = 0; fromResult = prev==='tour' }
  modal('album-view',t('Culture album','文化图鉴'),album(),fromResult ? tour : dismiss)
  overlay.querySelector('.panel-body')!.scrollTop = panelScroll
}
function showStories(value:number,clue:boolean) {
  panelScroll = overlay.querySelector('.panel-body')!.scrollTop
  const i = Math.floor(value/3)
  modal('story-view',clue?t('A little clue','场景线索'):t('Culture card','文化卡'),
    storyView(i,value%3,clue?'clue':'album'),()=>showAlbum(true))
}
function showScenes() {
  const prev = active
  modal('scenes',t('Choose a scene','选择场景'),sceneList(),prev==='tour'?tour:prev==='score'?score:dismiss)
}
function score() {
  if (!game) return
  const win = game.round.phase==='won'
  modal('score',win?t('You found them!','全都找到了！'):t("Time’s up!",'时间到！'),scoreView(game))
  if (win) preload((game.index+1)%5)
}
function tour() {
  burst(innerWidth/2,innerHeight/2,true)
  modal('tour-view',t('Festival complete','新春旅程完成'),tourView(),home)
  active='tour'
}

function preload(n:number) {
  const img = new Image()
  img.src = art(scenes[n])
  return img
}

async function startScene(index:number) {
  clean()
  const token = loadToken
  selected = index
  const img = preload(index)
  const timer = window.setTimeout(()=>{
    if (token===loadToken) modal('loading-view',loc(scenes[index].place),
      `<div class="loading"><img src="./art/scout.webp" alt=""><span>${t('Setting the scene…','正在布置场景…')}</span></div>`,home)
  },180)
  try {
    await img.decode()
  } catch {
    if (token===loadToken) modal('error',t('Scene unavailable','场景加载失败'),
      `<p>${t('Please check your connection.','请检查网络连接。')}</p><br>${primary('retry',t('Try again','重试'),'RotateCcw')}`,home)
    return
  } finally { clearTimeout(timer) }
  if (token!==loadToken) return
  dismiss()
  game = new Search(index,(i)=>modal('story-view',t('Culture card','文化卡'),storyView(index,i,'play'),resume),score)
  if (!save.taught) help(true)
  else resume()
}

function greeting() {
  const scout = document.querySelector<HTMLElement>('.scout')!
  const box = scout.getBoundingClientRect()
  audio.cue('hello')
  burst(box.x+box.width*.33,box.y+box.height*.5)
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
    scout.animate([{transform:'rotate(-6deg)'},{transform:'translateY(-12%) rotate(7deg)'},{transform:'none'}],{duration:460})
  }
}

document.addEventListener('click', e=>{
  const target = (e.target as Element).closest<HTMLButtonElement>('[data-act]')
  const act = target?.dataset.act
  if (act !== 'language') toggleLanguage(false)
  if (!target || !act) {
    if (e.target===overlay && active!=='story-view') back?.()
    return
  }
  const id = Number(target.dataset.id)
  audio.unlock()
  if (!['sound','scout','hint','start'].includes(act)) audio.cue('click')
  switch (act) {
    case 'language': toggleLanguage(); break
    case 'en': case 'zh':
      save.lang = act; persist(); localize(); home(); break
    case 'sound':
      save.sound = !save.sound; persist()
      audio.unlock(); audio.refresh(); audio.cue('click')
      document.querySelectorAll('[data-act=sound]').forEach(b=>b.outerHTML=soundButton())
      break
    case 'scout': greeting(); break
    case 'help': help(); break
    case 'home': home(); break
    case 'back': back?.(); break
    case 'album': showAlbum(active==='story-view'); break
    case 'reread': case 'clue': showStories(id,act==='clue'); break
    case 'scenes': showScenes(); break
    case 'play': void startScene(next()); break
    case 'scene': void startScene(id); break
    case 'retry': void startScene(selected); break
    case 'next': void startScene(selected<4 ? selected+1:next()); break
    case 'tour': tour(); break
    case 'start': case 'resume': resume(); break
    case 'pause': pause(); break
    case 'minus': case 'plus': game?.view.zoom(act==='minus'?-1:1); break
    case 'hint': game?.hint(); break
  }
})
document.addEventListener('keydown',e=>{
  if (e.key==='Escape') {
    const menu = document.querySelector<HTMLElement>('.lang-menu')
    if (menu && !menu.hidden) toggleLanguage(false)
    else if (active) back?.()
    else pause()
  }
  if (e.key==='Tab' && active) {
    const buttons = [...overlay.querySelectorAll<HTMLButtonElement>('button:not([disabled])')]
    const i = buttons.indexOf(document.activeElement as HTMLButtonElement)
    if (buttons.length && (i===-1 || (!e.shiftKey && i===buttons.length-1) || (e.shiftKey && i===0))) {
      e.preventDefault()
      buttons[e.shiftKey?buttons.length-1:0].focus()
    }
  }
})
document.addEventListener('visibilitychange',()=>{
  if (document.hidden && game?.round.phase==='search') pause()
  audio.visibility()
})
window.addEventListener('pagehide',()=>{
  if (game?.round.phase==='search') pause()
})
localize()
home()
window.addEventListener('load',()=>preload(next()))
