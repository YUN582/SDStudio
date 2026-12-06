import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
let mobile = false;
const appState = { uiLayoutTemplate: 'classic', uiToolbar: {}, genWidget: { detached: false }, genControlOverlayCount: 0, mobileV2QuickBar: false, quickGenerationOpen: true, openQuickGeneration: jest.fn() };
jest.mock('..', () => ({ get isMobile() { return mobile; } }));
jest.mock('../AppService', () => ({ appState }));
jest.mock('../mobileV2', () => ({ isV2: () => false, V2_QUICK_BAR_SLOT_ID: 'quick' }));
jest.mock('../../componenets/SessionSelect', () => ({ __esModule: true, default: () => <div data-testid="project-selector" /> }));
jest.mock('../../componenets/TobBar', () => ({ AppToolbarControls: () => <div data-testid="app-controls" /> }));
jest.mock('../../componenets/TaskQueueControl', () => ({ __esModule: true, default: () => <div data-testid="generation-controls" /> }));
jest.mock('../../componenets/GenControlWidget', () => ({ GenControlHandle: () => null }));
jest.mock('../../componenets/UndoBarSlot', () => ({ UndoBarSlot: () => null }));
import ProjectTopBar from '../../componenets/ProjectTopBar';
import BottomBar from '../../componenets/BottomBar';
import PersonalTab from '../../componenets/ConfigPersonalTab';

afterEach(() => { mobile = false; appState.uiLayoutTemplate = 'classic'; });
test.each(['classic', 'compact'])('%s desktop places project selection above and generation controls below once', layout => {
  appState.uiLayoutTemplate = layout;
  const ui = render(<><ProjectTopBar /><BottomBar /></>);
  expect(screen.getAllByTestId('project-selector')).toHaveLength(1);
  expect(screen.getAllByTestId('generation-controls')).toHaveLength(1);
  expect(ui.container.querySelector('[data-project-top-bar]')?.contains(screen.getByTestId('project-selector'))).toBe(true);
  expect(ui.container.querySelector('[data-gen-dock]')?.contains(screen.getByTestId('project-selector'))).toBe(false);
  expect(ui.container.querySelector('[data-project-top-bar]')?.contains(screen.getByTestId('app-controls'))).toBe(true);
});
test.each(['sidebar', 'modern'])('%s keeps the dedicated project surface without a duplicate top selector', layout => {
  appState.uiLayoutTemplate = layout;
  render(<ProjectTopBar />);
  expect(screen.queryByTestId('project-selector')).toBeNull();
  expect(screen.getByTestId('app-controls')).not.toBeNull();
});
test('mobile keeps its own project placement', () => {
  mobile = true;
  render(<ProjectTopBar />);
  expect(screen.queryByTestId('project-selector')).toBeNull();
});

test.each(['classic', 'compact', 'sidebar', 'modern'])('%s exposes quick generation in the app toolbar without a project', layout => {
  appState.uiLayoutTemplate = layout;
  const view = render(<ProjectTopBar />);
  const button = screen.getByRole('button', { name: '빠른 생성' });
  expect(button.getAttribute('aria-pressed')).toBe('true');
  expect(view.container.querySelector('[data-project-top-bar]')?.contains(button)).toBe(true);
  fireEvent.click(button);
  expect(appState.openQuickGeneration).toHaveBeenCalled();
});
// Startup help is now in LayoutTab; configScreenSplit.test.tsx covers its default, opt-in and save behavior.
