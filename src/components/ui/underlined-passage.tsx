type Segment = { text: string; underline: boolean }

function splitByUnderlines(passage: string, underlines: string[]): Segment[] {
  let segments: Segment[] = [{ text: passage, underline: false }]
  underlines.forEach(u => {
    if (!u) return
    const next: Segment[] = []
    segments.forEach(seg => {
      if (seg.underline) { next.push(seg); return }
      const idx = seg.text.indexOf(u)
      if (idx === -1) { next.push(seg); return }
      if (idx > 0) next.push({ text: seg.text.slice(0, idx), underline: false })
      next.push({ text: u, underline: true })
      const rest = seg.text.slice(idx + u.length)
      if (rest) next.push({ text: rest, underline: false })
    })
    segments = next
  })
  return segments
}

export function UnderlinedPassage({ passage, underlines }: { passage: string; underlines: string[] }) {
  const segments = splitByUnderlines(passage, underlines)
  return (
    <p className="text-sm leading-relaxed whitespace-pre-wrap">
      {segments.map((seg, i) => seg.underline
        ? <u key={i} className="decoration-2 underline-offset-2">{seg.text}</u>
        : <span key={i}>{seg.text}</span>
      )}
    </p>
  )
}
