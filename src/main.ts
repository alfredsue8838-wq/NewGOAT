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

document.addEventListener('click', (e) => {
  const target = (e.target as Element).closest<HTMLButtonElement>('[data-act]')
  const act = target?.dataset.act
  if (act !== 'language') toggleLanguage(false)
  if (!target || !act) return
  switch (act) {
    case 'language': toggleLanguage(); break
    case 'en': case 'zh':
      save.lang = act; persist(); localize(); home(); break
    case 'sound':
      save.sound = !save.sound; persist(); target.outerHTML = soundButton(); break
  }
})

localize()
home()
