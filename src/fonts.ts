// Shared by the three stationery styles, envelope signature and fortune PNG.
export const webFonts: ReadonlyArray<[family: string, src: string, weight?: string]> = [
  ['Plum', '/fonts/PlumSerif.woff2', '700'],
  ['PlumBrush', '/fonts/PlumBrush.woff2'],
  ['MaruBuri', '/fonts/MaruBuri-Regular.woff2'],
  [
    'Griun_DukSoon-Rg',
    'https://cdn.jsdelivr.net/gh/Project-Noonnu/2609271756@griun-duksoon-rg/griun-duksoon-rg/Griun_DukSoon-Rg.woff2',
  ],
  [
    'DeogonPrincess',
    'https://cdn.jsdelivr.net/gh/projectnoonnu/noonfonts_2205@1.0/DeogonPrincess.woff2',
  ],
  ['Gilwonok', 'https://cdn.jsdelivr.net/gh/projectnoonnu/noonfonts_ten@1.0/Her-Gilwonok.woff'],
  ['Leeoksun', 'https://cdn.jsdelivr.net/gh/projectnoonnu/noonfonts_ten@1.0/Her-Leeoksun.woff'],
  [
    'KyoboHandwriting2020A',
    'https://cdn.jsdelivr.net/gh/projectnoonnu/noonfonts_2112@1.0/KyoboHandwriting2020A.woff',
  ],
]

export async function prepareFonts(timeout = 8000) {
  if (!globalThis.document?.fonts || !globalThis.FontFace) return
  // Load detached faces, then commit the available set once. Late downloads
  // can warm the browser cache without reflowing a letter someone is writing.
  const loaded: FontFace[] = []
  const requests = webFonts.map(async ([family, src, weight = '400']) => {
    const face = new FontFace(family, `url("${src}")`, { weight })
    loaded.push(await face.load())
  })
  let timer: ReturnType<typeof setTimeout> | undefined
  try {
    await Promise.race([
      Promise.allSettled(requests),
      new Promise<void>((resolve) => {
        timer = setTimeout(resolve, timeout)
      }),
    ])
  } finally {
    clearTimeout(timer)
  }
  for (const face of loaded) document.fonts.add(face)
}

export const initialFonts = prepareFonts()
