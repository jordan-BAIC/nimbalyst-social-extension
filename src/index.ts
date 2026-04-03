import { TweetViewerEditor } from './TweetViewerEditor';
import { SocialPluginSettings } from './SettingsPanel';
import { aiTools } from './aiTools';
import './styles.css';

export const components = {
  TweetViewerEditor,
};

export const settingsPanel = {
  SocialPluginSettings,
};

export { aiTools };

export function activate() {
  console.log('Social Plugin extension activated');
}

export function deactivate() {
  console.log('Social Plugin extension deactivated');
}
