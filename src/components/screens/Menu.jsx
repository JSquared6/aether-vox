import { useDraft } from '../../hooks/useDraft.js';
import Sheet from '../ui/Sheet.jsx';
import Tabs, { TabPanel } from '../ui/Tabs.jsx';
import HelpTab from './menu/HelpTab.jsx';
import ProfileTab from './menu/ProfileTab.jsx';
import SettingsTab from './menu/SettingsTab.jsx';
import ShareTab from './menu/ShareTab.jsx';

const TABS = [
  { id: 'help', label: 'HELP' },
  { id: 'profile', label: 'PROFILE' },
  { id: 'share', label: 'SHARE' },
  { id: 'settings', label: 'SETTINGS' },
];

/**
 * The four menu tabs.
 *
 * @param {object} props
 * @param {() => void} props.onClose
 * @param {(layer: string) => void} props.onOpen opens another screen on top of the menu
 * @param {import('../../hooks/useMessage.js').Say} props.say
 */
export default function Menu({ onClose, onOpen, say }) {
  const [tab, setTab] = useDraft('menu-tab', TABS[0].id); // Back returns to the same tab
  return (
    <Sheet title="Menu" tall onClose={onClose}>
      <Tabs name="menu" tabs={TABS} active={tab} onSelect={setTab} />
      <TabPanel name="menu">
        {tab === 'help' && <HelpTab onOpen={onOpen} />}
        {tab === 'profile' && <ProfileTab say={say} />}
        {tab === 'share' && <ShareTab />}
        {tab === 'settings' && <SettingsTab say={say} />}
      </TabPanel>
    </Sheet>
  );
}
