import React from 'react';
import { fireEvent, render, waitFor, within } from '@testing-library/react';

const mockContexts: Record<string, any> = {};
const mockBackend = { openPath: jest.fn(), openImageEditor: jest.fn(), watchImage: jest.fn(), copyImageToClipboard: jest.fn(), getConfig: jest.fn() };
const mockImages = { fetchImage: jest.fn() };
const mockHistory = { resolve: jest.fn() };
const mockAppend = jest.fn();
const mockQuick = jest.fn();
const mockUpscale = jest.fn();
let mockModel = '4-5-full';
const mockState = {
  curSession: {} as object,
  selectedSceneCount: () => 0,
  contextSceneType: 'scene',
  pushMessage: jest.fn(),
  openExternalImage: jest.fn(),
  saveImageAsGlobalPreset: jest.fn(),
  saveImageAsCharacterPreset: jest.fn(),
  saveImageToArtistLibrary: jest.fn(),
};

// Substitute only the menu host. Render AppContextMenu and run its actual click handlers.
jest.mock('react-contexify', () => {
  const R = require('react');
  const Context = R.createContext(null);
  return {
    Menu: ({ id, children }: any) => R.createElement(Context.Provider, { value: id },
      R.createElement('section', { role: 'menu', 'aria-label': id }, children)),
    Item: ({ id, hidden, disabled, onClick, children }: any) => {
      const menu = R.useContext(Context);
      const props = { ctx: mockContexts[menu] };
      if (typeof hidden === 'function' ? hidden({ props }) : hidden) return null;
      return R.createElement('button', {
        role: 'menuitem', disabled: typeof disabled === 'function' ? disabled({ props }) : disabled,
        onClick: () => onClick({ id, props }),
      }, children);
    },
    Submenu: ({ label, disabled, children }: any) => {
      const menu = R.useContext(Context);
      const props = { ctx: mockContexts[menu] };
      return R.createElement('div', { 'data-submenu': true },
        R.createElement('button', { role: 'menuitem', 'aria-haspopup': true,
          disabled: typeof disabled === 'function' ? disabled({ props }) : disabled }, label),
        children);
    },
    Separator: () => R.createElement('hr'),
  };
});
jest.mock('..', () => ({
  backend: mockBackend, imageService: mockImages, imageHistoryService: mockHistory,
  isMobile: false,
  workFlowService: { getDef: () => ({ sharedVars: [{ name: 'vibes' }, { name: 'characterReferences' }] }), i2iFlows: [] },
}));
jest.mock('../AppService', () => ({ appState: mockState }));
jest.mock('../types', () => ({ ContextMenuType: {
  Scene: 'scene', GallaryImage: 'gallary_image', Image: 'image', HistoryImage: 'history_image', Style: 'style',
} }));
jest.mock('../inpaintInput', () => ({}));
jest.mock('../ImageService', () => ({ dataUriToBase64: () => 'metadata-base64' }));
jest.mock('../imageStateUndo', () => ({}));
jest.mock('../TrashService', () => ({}));
jest.mock('../deleteFlowRules', () => ({}));
jest.mock('../SessionService', () => ({}));
jest.mock('../workflows/OneTimeFlows', () => ({ oneTimeFlows: [{ text: '배경제거', handler: (...args: any[]) => mockQuick(...args) }] }));
jest.mock('../workflows/NaiUpscaleFlow', () => ({ queueNaiUpscaleImages: (...args: any[]) => mockUpscale(...args) }));
jest.mock('../importedImageActions', () => ({ appendImportedImage: (...args: any[]) => mockAppend(...args) }));
jest.mock('../../componenets/useGlobalModelVersion', () => ({ useGlobalModelVersion: () => mockModel }));
jest.mock('../../componenets/BrushTool', () => ({ getImageDimensions: async () => ({ width: 832, height: 1216 }) }));
jest.mock('../../componenets/ModalOverlay', () => ({
  __esModule: true,
  default: ({ isOpen, children, footer }: any) => isOpen ? <div role="dialog">{children}{footer}</div> : null,
}));
jest.mock('../util', () => ({ extractPromptDataFromBase64: async () => undefined }));
jest.mock('../sceneQueueActions', () => ({}));
jest.mock('../sceneSeedGroups', () => ({}));
jest.mock('../i2iBatchFlow', () => ({}));
jest.mock('../variantBatchFlow', () => ({}));
jest.mock('../sceneSelectorHost', () => ({}));
jest.mock('../sceneOrderUndo', () => ({}));
jest.mock('../presetUndo', () => ({}));
jest.mock('../presetDeleteConfirm', () => ({}));
jest.mock('../sceneStructureUndo', () => ({}));
jest.mock('../deleteUndo', () => ({}));
jest.mock('../undoService', () => ({}));
jest.mock('../nameInput', () => ({}));
jest.mock('../sceneFieldUndo', () => ({}));
jest.mock('../sceneCopyFlow', () => ({}));
jest.mock('../../componenets/contextMenuBack', () => ({ contextMenuBackLayer: () => () => {} }));

import { AppContextMenu } from '../../componenets/AppContextMenu';

const imageMenus = ['gallary_image', 'image', 'history_image'];
const scene = { name: 'source', type: 'scene' };
const entry = { id: 'history-id', path: 'source.png' };
beforeEach(() => {
  jest.clearAllMocks();
  mockState.curSession = { selectedWorkflow: { workflowType: 'SDImageGen', presetName: 'current' } };
  mockModel = '4-5-full';
  mockContexts.gallary_image = { path: ['source.png'], scene };
  mockContexts.image = { path: 'source.png', scene };
  mockContexts.history_image = { entry, onOpenImage: jest.fn() };
  mockBackend.openImageEditor.mockResolvedValue(undefined);
  mockBackend.openPath.mockResolvedValue(undefined);
  mockBackend.watchImage.mockResolvedValue(undefined);
  mockImages.fetchImage.mockResolvedValue('data:image/png;base64,metadata-base64');
  mockBackend.getConfig.mockResolvedValue({ modelVersion: '4-5-full' });
  mockHistory.resolve.mockResolvedValue({ session: mockState.curSession, scene });
});

function mountMenu(name: string) {
  const view = render(<AppContextMenu />);
  return within(view.getByRole('menu', { name }));
}

test.each(imageMenus)('%s opens the selected file in the system viewer without starting an editor watch', async name => {
  const menu = mountMenu(name);
  fireEvent.click(menu.getByRole('menuitem', { name: '이미지 뷰어에서 열기' }));
  await waitFor(() => expect(mockBackend.openPath).toHaveBeenCalledWith('source.png'));
  expect(mockBackend.watchImage).not.toHaveBeenCalled();
});

test('viewer errors produce a readable message', async () => {
  mockBackend.openPath.mockRejectedValue(new Error('no default app'));
  fireEvent.click(mountMenu('image').getByRole('menuitem', { name: '이미지 뷰어에서 열기' }));
  await waitFor(() => expect(mockState.pushMessage).toHaveBeenCalledWith(expect.stringContaining('이미지 뷰어를 열지 못했습니다'), 'error'));
});

test('multiple selected images do not expose the single-image viewer action', () => {
  mockContexts.gallary_image.path = ['source.png', 'second.png'];
  expect(mountMenu('gallary_image').queryByRole('menuitem', { name: '이미지 뷰어에서 열기' })).toBeNull();
});

test.each(imageMenus)('%s has one editor, one metadata entry and one global-preset entry', (name) => {
  const menu = mountMenu(name);
  expect(menu.getAllByRole('menuitem', { name: '이미지 편집' })).toHaveLength(1);
  expect(menu.getAllByRole('menuitem', { name: '메타 정보 보기' })).toHaveLength(1);
  expect(menu.getAllByRole('menuitem', { name: '글로벌 프리셋 추가' })).toHaveLength(1);
});

test.each(imageMenus)('%s opens the editor before watching the file', async (name) => {
  const menu = mountMenu(name);
  fireEvent.click(menu.getByRole('menuitem', { name: '이미지 편집' }));
  await waitFor(() => expect(mockBackend.watchImage).toHaveBeenCalledWith('source.png'));
  expect(mockBackend.openImageEditor).toHaveBeenCalledWith('source.png');
  expect(mockBackend.openImageEditor.mock.invocationCallOrder[0])
    .toBeLessThan(mockBackend.watchImage.mock.invocationCallOrder[0]);
});

test.each(imageMenus)('%s does not leave a watcher after a failed editor launch', async (name) => {
  mockBackend.openImageEditor.mockRejectedValue(new Error('launch failed'));
  fireEvent.click(mountMenu(name).getByRole('menuitem', { name: '이미지 편집' }));
  await waitFor(() => expect(mockState.pushMessage).toHaveBeenCalledWith(expect.any(String), 'error'));
  expect(mockBackend.watchImage).not.toHaveBeenCalled();
});

test.each(imageMenus)('%s opens metadata for the selected image with its current-project scene', async (name) => {
  fireEvent.click(mountMenu(name).getByRole('menuitem', { name: '메타 정보 보기' }));
  await waitFor(() => expect(mockState.openExternalImage).toHaveBeenCalledWith('metadata-base64', scene, 'source.png'));
  expect(mockImages.fetchImage).toHaveBeenCalledWith('source.png');
});

test('history from another project never supplies that scene as the current apply target', async () => {
  mockHistory.resolve.mockResolvedValue({ session: {}, scene });
  fireEvent.click(mountMenu('history_image').getByRole('menuitem', { name: '메타 정보 보기' }));
  await waitFor(() => expect(mockState.openExternalImage).toHaveBeenCalledWith('metadata-base64', undefined, undefined));
});

test('batch gallery selection hides the single-file editor and metadata action', () => {
  mockContexts.gallary_image.path.push('other.png');
  const menu = mountMenu('gallary_image');
  expect(menu.queryByRole('menuitem', { name: '이미지 편집' })).toBeNull();
  expect(menu.queryByRole('menuitem', { name: '메타 정보 보기' })).toBeNull();
});

test.each(imageMenus)('%s adds a global preset once', async (name) => {
  fireEvent.click(mountMenu(name).getByRole('menuitem', { name: '글로벌 프리셋 추가' }));
  await waitFor(() => expect(mockState.saveImageAsGlobalPreset).toHaveBeenCalledTimes(1));
  expect(mockState.saveImageAsGlobalPreset).toHaveBeenCalledWith('source.png');
});

test('history image navigation reuses the card preview action', () => {
  fireEvent.click(mountMenu('history_image').getByRole('menuitem', { name: '이미지로 이동' }));
  expect(mockContexts.history_image.onOpenImage).toHaveBeenCalledTimes(1);
});

test('an already open history image does not offer a dead navigation action', () => {
  delete mockContexts.history_image.onOpenImage;
  expect(mountMenu('history_image').queryByRole('menuitem', { name: '이미지로 이동' })).toBeNull();
});

test.each(imageMenus)('%s copies image pixels to the OS clipboard', async (name) => {
  fireEvent.click(mountMenu(name).getByRole('menuitem', { name: '이미지 복사' }));
  await waitFor(() => expect(mockBackend.copyImageToClipboard).toHaveBeenCalledWith('source.png'));
  expect(mockBackend.copyImageToClipboard).toHaveBeenCalledTimes(1);
});

test.each(imageMenus)('%s groups libraries together and keeps deletion last', (name) => {
  const menu = mountMenu(name);
  const rows = menu.getAllByRole('menuitem');
  expect(rows.at(-1)?.textContent).toBe('이미지 삭제');
  expect(menu.queryByRole('menuitem', { name: /업스케일/ })).toBeNull();
  const library = menu.getByRole('menuitem', { name: '라이브러리에 추가' }).parentElement!;
  expect(within(library).getByRole('menuitem', { name: '글로벌 프리셋 추가' })).toBeDefined();
  expect(within(library).getByRole('menuitem', { name: '캐릭터 프리셋 추가' })).toBeDefined();
  expect(within(library).getByRole('menuitem', { name: '작가 라이브러리 추가' })).toBeDefined();
});

test.each(imageMenus)('%s adds selected pixels to the current project reference', async (name) => {
  fireEvent.click(mountMenu(name).getByRole('menuitem', { name: '레퍼런스에 추가' }));
  await waitFor(() => expect(mockAppend).toHaveBeenCalledWith(mockState.curSession, 'metadata-base64', 'reference', '4-5-full', expect.any(Object)));
});

test('multi-selection adds each selected image to vibes once', async () => {
  mockContexts.gallary_image.path.push('other.png');
  fireEvent.click(mountMenu('gallary_image').getByRole('menuitem', { name: '바이브 트랜스퍼에 추가' }));
  await waitFor(() => expect(mockAppend).toHaveBeenCalledTimes(2));
  expect(mockImages.fetchImage.mock.calls.map(call => call[0])).toEqual(['source.png', 'other.png']);
});

test('V5 disables unsupported vibe use while retaining reference use', () => {
  mockModel = '5-full';
  const menu = mountMenu('gallary_image');
  expect((menu.getByRole('menuitem', { name: '바이브 트랜스퍼에 추가' }) as HTMLButtonElement).disabled).toBe(true);
  expect((menu.getByRole('menuitem', { name: '레퍼런스에 추가' }) as HTMLButtonElement).disabled).toBe(false);
});

test.each(imageMenus)('%s opens the shared choices and queues upscale only after it is chosen', async (name) => {
  const view = render(<AppContextMenu />);
  fireEvent.click(within(view.getByRole('menu', { name })).getByRole('menuitem', { name: '이미지 변형' }));
  const modal = await view.findByRole('dialog');
  const upscale = within(modal).getByRole('button', { name: /업스케일 ×2/ }) as HTMLButtonElement;
  await waitFor(() => expect(upscale.disabled).toBe(false));
  expect(mockUpscale).not.toHaveBeenCalled();
  fireEvent.click(upscale);
  await waitFor(() => expect(mockUpscale).toHaveBeenCalledWith(mockState.curSession, [{ scene, path: 'source.png' }]));
});

test('quick transformations preserve each selected image owner', async () => {
  const variant = { name: 'paint', type: 'inpaint' };
  mockContexts.gallary_image.path.push('variant.png');
  mockContexts.gallary_image.exportImages = new Map([[scene, ['source.png']], [variant, ['variant.png']]]);
  const view = render(<AppContextMenu />);
  fireEvent.click(within(view.getByRole('menu', { name: 'gallary_image' })).getByRole('menuitem', { name: '이미지 변형' }));
  fireEvent.click(within(await view.findByRole('dialog')).getByRole('button', { name: '배경 제거' }));
  await waitFor(() => expect(mockQuick).toHaveBeenCalledTimes(2));
  expect(mockQuick.mock.calls.map(call => [call[1], call[2]])).toEqual([[scene, 'metadata-base64'], [variant, 'metadata-base64']]);
});
