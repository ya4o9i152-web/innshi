const ENUM_MARKER_RE = /([①②③④⑤⑥⑦⑧⑨⑩⑪⑫⑬⑭⑮⑯⑰⑱⑲⑳])/g

// 「①〜、②〜、③〜」のように丸数字の列挙が改行なしで詰め込まれた設問文を、
// マーカーごとに改行して読みやすくする。丸数字が含まれない場合は元のテキストのまま。
export function breakEnumeratedText(text: string): string {
  if (!ENUM_MARKER_RE.test(text)) return text
  return text.replace(ENUM_MARKER_RE, '\n$1').replace(/^\n/, '')
}
