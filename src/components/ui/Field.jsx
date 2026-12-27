/** A labelled text box. Pass as="textarea" for several lines; other props go to the input itself. */
export default function Field({ label, as: Input = 'input', ...props }) {
  return (
    <label className="flex flex-col gap-1">
      <span className="dymo self-start">{label}</span>
      <Input className="field" autoComplete="off" {...props} />
    </label>
  );
}
