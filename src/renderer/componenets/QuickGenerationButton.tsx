import { observer } from 'mobx-react-lite';
import { FaBolt } from 'react-icons/fa';
import { appState } from '../models/AppService';

export const QuickGenerationButton = observer(() => (
  <button
    type="button"
    aria-pressed={appState.quickGenerationOpen}
    className={'round-button h-8 flex-none gap-1.5 text-sm ' + (appState.quickGenerationOpen ? 'back-sky' : 'back-gray')}
    onClick={() => appState.openQuickGeneration()}
  >
    <FaBolt size={14} aria-hidden="true" />
    빠른 생성
  </button>
));
