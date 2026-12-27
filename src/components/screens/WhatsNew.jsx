import Button from '../ui/Button.jsx';
import Sheet from '../ui/Sheet.jsx';

/**
 * Release notes, shown once after an update.
 *
 * @param {object} props
 * @param {import('../../content/changelog.js').Release[]} props.releases
 * @param {() => void} props.onClose
 * @param {(steps: import('../../content/tour.js').TourStep[]) => void} props.onShowMe
 */
export default function WhatsNew({ releases, onClose, onShowMe }) {
  const newSteps = releases.flatMap((release) => release.tour ?? []);
  return (
    <Sheet title="What's new" onClose={onClose}>
      {releases.map(({ version, title, items }) => (
        <article key={version} className="panel p-3 flex flex-col gap-2">
          <div className="flex justify-between items-start gap-2">
            <h3 className="text-sm font-bold">{title}</h3>
            <span className="paper-label shrink-0">v{version}</span>
          </div>
          <ul className="list-disc pl-5 text-sm flex flex-col gap-1">
            {items.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </article>
      ))}
      {newSteps.length > 0 && (
        <Button look="primary" onClick={() => onShowMe(newSteps)}>
          SHOW ME
        </Button>
      )}
      <Button onClick={onClose}>GOT IT</Button>
    </Sheet>
  );
}
