// Use the same decoded image for the envelope and both faces of the letter.
// Start the requests alongside the scene chunk, before constructing any meshes.
async function image(src: string) {
  const source = new Image()
  source.src = src
  await source.decode()
  return source
}

export async function loadPaperArt() {
  const [fibre, flowers, children] = await Promise.all([
    image(new URL('../hanji.webp', import.meta.url).href),
    image(new URL('../morning-glory.webp', import.meta.url).href),
    image(new URL('../new-year-print.svg', import.meta.url).href),
  ])
  return { fibre, flowers, children }
}

export type PaperArt = Awaited<ReturnType<typeof loadPaperArt>>
