export function questions(input: string) {
  const lines = input
    .trim()
    .split(
      /(?<!\bline|\brow|\bpage|\bchapter|\bsection|\bnumber)\s+(?=\d{1,2}[.)]\s+)|(?<=[?？])\s+|\n+(?=\s*(?:[-•*]\s|(?:what|who|how|why|where|when|which|explain|compare|summari[sz]e|describe)\b))/i,
    );
  return lines
    .map((line) => line.trim().replace(/^[-•*]\s+/, ""))
    .filter(Boolean);
}
