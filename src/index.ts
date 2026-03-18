import { TweetViewerEditor } from './TweetViewerEditor';
import { aiTools } from './aiTools';
import './styles.css';

export const components = {
  TweetViewerEditor,
};

export { aiTools };

export function activate() {
  console.log('Tweet Viewer extension activated');
}

export function deactivate() {
  console.log('Tweet Viewer extension deactivated');
}
