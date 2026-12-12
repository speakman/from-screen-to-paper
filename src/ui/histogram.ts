export function paintBins(
  ctx: CanvasRenderingContext2D,
  bins: Uint32Array,
  { marker, upperShadow }: { marker?: number | undefined; upperShadow?: number } = {},
): void {
  const { width, height } = ctx.canvas
  const scale = width / bins.length
  ctx.fillStyle = '#ececec'
  ctx.fillRect(0, 0, width, height)
  if (upperShadow !== undefined) {
    ctx.fillStyle = '#ccc'
    ctx.fillRect(0, 0, (upperShadow + 1) * scale, height)
    ctx.fillStyle = '#4d4d4d'
    ctx.fillRect((upperShadow + 1) * scale, 0, 2, height)
  }
  const max = Math.max(1, ...bins)
  ctx.fillStyle = '#323232'
  for (const [i, count] of bins.entries()) {
    const bar = count / max * (height - 10)
    ctx.fillRect(i * scale, height - bar, scale, bar)
  }
  if (marker !== undefined) {
    const x = marker * scale
    ctx.fillStyle = '#f0f0f0'
    ctx.fillRect(x - 2, 0, 6, height)
    ctx.fillStyle = '#1a1a1a'
    ctx.fillRect(x, 0, 2, height)
  }
}
