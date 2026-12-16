export type Challenge = { index:number, seed:number, goal:number }
export function parseChallenge(hash: string): Challenge | undefined {
  const m = /^#play=([1-5])\.([0-9]{1,2})\.([0-9]{1,3})$/.exec(hash)
  if (!m || Number(m[2])>31 || Number(m[3])>600) return
  return {index:Number(m[1])-1,seed:Number(m[2]),goal:Number(m[3])*100}
}

export function link(base: string, challenge?: Challenge) {
  const url = new URL(base)
  url.search = ''
  url.hash = challenge ? `play=${challenge.index+1}.${challenge.seed}.${Math.ceil(challenge.goal/100)}` : ''
  return url.href
}
