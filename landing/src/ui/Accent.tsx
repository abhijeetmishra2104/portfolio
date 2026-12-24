/**
 * A title with its last word in italic, the way the opening screen sets the
 * name. One-word titles stay roman.
 */
export function Accent({ text }: { text: string }) {
  const t = text.trimEnd();
  const i = t.lastIndexOf(' ');
  if (i < 0) return <>{text}</>;
  return (
    <>
      {t.slice(0, i + 1)}
      <em>{t.slice(i + 1)}</em>
    </>
  );
}
