/**
 * The word the Spirit Box is saying, glowing across the bottom of the meter. `text` is null between words.
 * The status line says it too, which is what screen readers read.
 *
 * @param {{ text: string | null }} props
 */
export default function SpiritWord({ text }) {
  return <div aria-hidden="true">{text && <p className="spirit-word">{text}</p>}</div>;
}
