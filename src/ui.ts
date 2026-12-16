import {
  createElement,
  Globe,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Volume2,
  VolumeX,
  X,
  CircleHelp,
  Pause,
  Play,
  RotateCcw,
  Home,
  Check,
  Share2,
  Download,
  Link,
  ZoomIn,
  ZoomOut,
  Move,
  Hand,
  Maximize,
  LockKeyhole,
  ArrowRight,
  Sparkles,
  MapPin,
  Clock3,
  Trophy,
} from 'lucide'
import { save, t } from './state'

const icons = {
  Globe,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Volume2,
  VolumeX,
  X,
  CircleHelp,
  Pause,
  Play,
  RotateCcw,
  Home,
  Check,
  Share2,
  Download,
  Link,
  ZoomIn,
  ZoomOut,
  Move,
  Hand,
  Maximize,
  LockKeyhole,
  ArrowRight,
  Sparkles,
  MapPin,
  Clock3,
  Trophy,
}

export const icon = (name: keyof typeof icons) =>
  createElement(icons[name], {
    'aria-hidden': 'true',
    'stroke-width': 2.6,
    width: '1em',
    height: '1em',
  }).outerHTML

export function item(name: 'map' | 'album' | 'hint' | 'cards' | 'clock' | 'star') {
  return `<i class="item ${name}" aria-hidden="true"></i>`
}

export function circle(action: string, label: string, content: string) {
  return `<button class="circle" aria-label="${label}" title="${label}" data-act="${action}">${content}</button>`
}

export function soundButton() {
  return circle(
    'sound',
    save.sound ? t('Mute', '关闭声音') : t('Sound on', '开启声音'),
    icon(save.sound ? 'Volume2' : 'VolumeX'),
  )
}

export function stars(count: number) {
  return `<div class="stars" role="img" aria-label="${count}/3">
    ${[1, 2, 3].map((i) => `<span class="${i <= count ? 'bright' : 'dim'}">${item('star')}</span>`).join('')}
  </div>`
}

export function primary(act: string, text: string, face?: keyof typeof icons) {
  return `<button class="primary" data-act="${act}">${face ? icon(face) : ''}<span>${text}</span></button>`
}

// Built at the scene's pixel scale. Each kid has a different expression.
export function kid(variant = 0) {
  const closed = '<path d="M32 47q5-9 11 0" fill="none" stroke-width="3.8"/>'
  const eye =
    '<ellipse cx="38" cy="44" rx="4.6" ry="6.4" fill="#36202b" stroke="none"/><circle cx="36.6" cy="41.4" r="1.8" fill="#fff" stroke="none"/>'
  const smile = '<path d="M44 53q6 5 12 0Q54 66 48 61Z" fill="#ea5663" stroke-width="2"/>'
  const mouth = '<path d="M44 55Q47 59 50 55Q53 59 56 55" stroke-width="2" fill="none"/>'
  const ear = `<path fill="#fff5db" d="M25 29Q13 25 2 40Q5 54 25 45Z"/><path d="M22 35Q14 34 7 41Q14 47 23 41" fill="#ffab87" stroke="none"/>
      <path d="M32 26Q20 16 29 2Q30 10 42 17L42 24Z" fill="#ffb946"/><path d="M26 13l7-3m-6 9 10-5" stroke-width="2" stroke="#ad551b"/>`
  return `<svg class="kid" viewBox="0 0 100 80" aria-hidden="true" fill="#fff8e9" stroke="#582536" stroke-width="2.9" stroke-linejoin="round" stroke-linecap="round">
    <path d="M28 55Q24 75 48 74T72 55" fill="#ec2034"/>
    <circle cx="50" cy="73" r="5" fill="#f9c231"/>
    ${ear}<g transform="translate(100 0) scale(-1 1)">${ear}</g>
    <path d="M22 41Q18 14 50 14Q82 14 78 41C86 55 70 67 50 67S14 55 22 41Z"/>
    <path d="M23 46C26 66 74 66 77 46Q82 64 50 65Q20 64 23 46" fill="#f9d7b3" stroke="none"/>
    <g fill="#ffab8b" stroke="none"><ellipse cx="30" cy="52" rx="6" ry="3.5"/><ellipse cx="70" cy="52" rx="6" ry="3.5"/></g>
    <path d="M25 33Q13 23 32 16Q35 7 47 12Q60 3 65 15Q82 14 76 31Q71 36 64 29Q53 38 45 31Q34 38 32 30Q28 34 25 33Z"/>
    <path d="M44 30C37 16 58 15 53 24Q51 27 49 24" stroke="#db9066" stroke-width="2" fill="none"/>
    <g class="eyes">${variant === 3 ? closed : eye}<g transform="translate(100 0) scale(-1 1)">${variant === 1 || variant === 3 ? closed : eye}</g></g>
    <path d="M47 50h6l-3 3Z" fill="#582536" stroke-width="2"/>
    ${variant === 2 ? '<ellipse cx="50" cy="58" rx="2" ry="3" fill="#532034"/>' : variant === 0 || variant === 3 ? smile : mouth}
    <g fill="#854335"><path d="M23 58Q33 55 36 67Q33 75 21 70Q15 64 23 58Z"/><path d="M77 58Q67 55 64 67Q67 75 79 70Q85 64 77 58Z"/></g>
  </svg>`
}
