/**
 * A labelled text box. Pass as="textarea" for several lines; other props go to the input itself.
 *
 * @param {React.InputHTMLAttributes<any> & { label: React.ReactNode, as?: any, ref?: any, rows?: number }} props
 */
export default function Field({ label, as: Input = 'input', ...props }) {
  return (
    <label className="flex flex-col gap-1">
      <span className="dymo self-start">{label}</span>
      <Input className="field" autoComplete="off" {...props} />
    </label>
  );
}
