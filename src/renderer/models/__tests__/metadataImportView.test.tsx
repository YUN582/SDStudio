import React from 'react';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
const extract = jest.fn();
const appendImage = jest.fn(async (..._args: any[]) => {});
const createI2I = jest.fn(async (..._args: any[]): Promise<any> => undefined);
const imageDimensions = jest.fn(async (..._args: any[]) => ({ width: 832, height: 1216 }));
const resizeImage = jest.fn(async (..._args: any[]) => 'resized-pixels');
jest.mock('../importedImageResize', () => ({ ...jest.requireActual('../importedImageResize'), resizeImportedI2IImage: (...args: any[]) => resizeImage(...args) }));
jest.mock('../importedImageActions', () => ({ appendImportedImage: (...args: any[]) => appendImage(...args), createImportedI2I: (...args: any[]) => createI2I(...args) }));
jest.mock('../referenceDefaults', () => ({ referenceDefaultsFor: () => ({ strength: 0.6, fidelity: 1, referenceType: 'character' }) }));
jest.mock('../../componenets/useGlobalModelVersion', () => ({ useGlobalModelVersion: () => 'v4.5' }));
jest.mock('../../componenets/FloatView', () => ({ FloatView: ({ children }: any) => <div>{children}</div> }));
jest.mock('../../componenets/InPaintEditor', () => ({ __esModule: true, default: ({ onConfirm }: any) => <div><span>I2I editor fixture</span><button onClick={onConfirm}>편집 마치기</button></div> }));

const close = jest.fn();
const record = { preset: jest.fn(), shared: jest.fn(), scene: jest.fn(), presetAdded: jest.fn(), commit: jest.fn() };
const confirmAsync = jest.fn(async () => true);
const state: any = { curSession: undefined, confirmAsync, incrementModalOverlay: jest.fn(), decrementModalOverlay: jest.fn(), pushMessage: jest.fn(), pushDialog: jest.fn() };
jest.mock('../AppService', () => ({ appState: state }));
jest.mock('..', () => ({ isMobile: false, backend: {}, sessionService: {}, workFlowService: {}, imageService: {}, globalPresetService: {} }));
jest.mock('../util', () => ({ extractPromptDataFromBase64: (...args: any[]) => extract(...args) }));
jest.mock('../../componenets/BrushTool', () => ({ base64ToDataUri: (s: string) => 'data:image/png;base64,' + s, getImageDimensions: (...args: any[]) => imageDimensions(...args) }));
jest.mock('../../componenets/SceneEditor', () => ({ PromptHighlighter: ({ text }: { text: string }) => <div>{text}</div> }));
jest.mock('../BackStackService', () => ({ backStackService: { push: jest.fn(() => ({ remove: jest.fn() })) } }));
jest.mock('../imageStateUndo', () => ({ beginMetaApplyRecord: () => record }));
jest.mock('../undoService', () => ({ undoService: { canRecord: () => false }, UNDO_TEXT: {} }));
import { ExternalImageView } from '../../componenets/ExternalImageView';
import { planSelectedPromptImport } from '../sdstudioPromptImport';
import { backend, globalPresetService, sessionService, workFlowService } from '..';
import { ModelVersion } from '../../backends/imageGen';
import { activatePresetSamplingFamily } from '../modelSamplingProfiles';

const source: any = { schemaVersion: 1, workflowType: 'SDImageGen', frontPrompt: 'new front', extraPrompt: 'new extra', middlePrompt: 'new middle', backPrompt: 'new back' };
let preset: any, session: any, scene: any, theme: HTMLElement;
beforeEach(() => {
  jest.clearAllMocks();
  imageDimensions.mockResolvedValue({ width: 832, height: 1216 });
  preset = { name: 'keep', frontPrompt: 'old front', backPrompt: 'old back', uc: 'old uc' };
  scene = { name: 'test', type: 'scene', slots: [[{ prompt: 'old middle', enabled: true }]] };
  session = { selectedWorkflow: { workflowType: 'SDImageGen', presetName: 'keep' }, presets: new Map([['SDImageGen', [preset]]]), presetShareds: new Map(), extraPrompt: 'old extra', addPreset: jest.fn() };
  workFlowService.buildPreset = jest.fn((type: string) => ({ type, frontPrompt: '', backPrompt: '', uc: '' })) as any;
  globalPresetService.addFromPresetAndImage = jest.fn(async () => ({ name: 'saved global' })) as any;
  state.curSession = session;
  extract.mockResolvedValue({ prompt: 'merged prompt', uc: 'new uc', characterPrompts: [], vibes: [], characterReferences: [], seed: 123,
    sdstudioMetadata: { promptSource: source }, resolution: { width: 832, height: 1216 } });
  theme = document.createElement('div');theme.setAttribute('data-app-theme-root', '');document.body.appendChild(theme);
});
afterEach(() => theme.remove());

async function open() {
  const clipped = document.createElement('div');clipped.style.transform = 'translateX(0)';clipped.style.overflow = 'hidden';theme.appendChild(clipped);
  render(<ExternalImageView image="fixture" onClose={close} scene={scene} />, { container: clipped });
  await screen.findByLabelText('적용할 프리셋');
  fireEvent.change(screen.getByLabelText('적용할 프리셋'), { target: { value: 'current' } });
  return clipped;
}
function selectOnly(name: string) {
  document.querySelectorAll<HTMLInputElement>('[data-metadata-preview] input[data-metadata-choice]').forEach(input => {
    const desired = input.getAttribute('aria-label') === name;
    if (!input.disabled && input.checked !== desired) fireEvent.click(input);
  });
}

test('portals above the clipped main region and places import checkboxes beside their data', async () => {
  const clipped = await open();
  expect(clipped.querySelector('[data-metadata-import]')).toBeNull();
  expect(theme.querySelector('[data-metadata-import]')).toBeTruthy();
  const frame = document.querySelector('[data-modal-size=xl]')!;
  expect((frame as HTMLElement).style.height).toBe('92vh');
  expect((frame.parentElement as HTMLElement).style.backdropFilter).toBe('blur(8px)');
  expect(frame.parentElement!.className).toContain('fixed inset-0');
  expect(document.querySelectorAll('[data-metadata-options] input[type=checkbox]')).toHaveLength(0);
  expect(screen.queryByLabelText('추가(프로젝트) 프롬프트')).toBeNull();
  const promptSection = document.querySelector<HTMLElement>('[data-metadata-section="프롬프트"]')!;
  for (const name of ['상위 프롬프트', '중간 프롬프트', '하위 프롬프트']) {
    expect(within(promptSection).getByRole('checkbox', { name })).toBeDefined();
  }
  expect(within(document.querySelector<HTMLElement>('[data-metadata-section="네거티브 프롬프트"]')!)
    .getByRole('checkbox', { name: '네거티브 프롬프트' })).toBeDefined();
  const info = screen.getByRole('complementary', { name: '생성 정보' });
  for (const name of ['모델·공통 설정', '파라미터', '시드', '해상도']) {
    expect(within(info).getByRole('checkbox', { name })).toBeDefined();
  }
  fireEvent.click(screen.getByLabelText('닫기'));
  await waitFor(() => expect(close).toHaveBeenCalledTimes(1));
});

test.each(['상위 프롬프트', '하위 프롬프트', '중간 프롬프트'])('applies only %s and leaves other sections untouched', async name => {
  await open();selectOnly(name);
  fireEvent.click(screen.getByRole('button', { name: '적용' }));
  await waitFor(() => expect(close).toHaveBeenCalledTimes(1));
  expect(preset.frontPrompt).toBe(name === '상위 프롬프트' ? 'new front' : 'old front');
  expect(preset.backPrompt).toBe(name === '하위 프롬프트' ? 'new back' : 'old back');
  expect(scene.slots[0][0].prompt).toBe(name === '중간 프롬프트' ? 'new middle' : 'old middle');
  expect(session.extraPrompt).toBe(name === '중간 프롬프트' ? 'new extra' : 'old extra');expect(preset.uc).toBe('old uc');
  expect(record.commit).toHaveBeenCalledTimes(1);
  expect(confirmAsync).not.toHaveBeenCalled();
});

test('allows copying the metadata body and groups seed and resolution with parameters', async () => {
  await open();
  const preview = document.querySelector('[data-metadata-preview]')!;
  expect(preview.hasAttribute('data-selectable-text')).toBe(true);
  expect(preview.getAttribute('tabindex')).toBe('0');
  const parameters = document.querySelector('[data-metadata-parameters]')!;
  expect(parameters.contains(screen.getByText('123'))).toBe(true);
  expect(parameters.contains(screen.getByText('832 × 1216'))).toBe(true);
  expect(document.querySelectorAll('[data-metadata-resolution]')).toHaveLength(1);
});

test('attachment checkboxes stay with their previews and reflect the global target restrictions', async () => {
  extract.mockResolvedValue({ prompt: 'robot', uc: '', characterPrompts: [{ id: 'robot', prompt: 'red robot' }],
    vibes: [{ strength: 0.6, info: 1 }], characterReferences: [{ strength: 0.7 }] });
  await open();
  for (const name of ['캐릭터 프롬프트', '바이브 트랜스퍼', '캐릭터 레퍼런스']) {
    const section = document.querySelector<HTMLElement>(`[data-metadata-section="${name}"]`)!;
    expect(within(section).getByRole('checkbox', { name })).toBeDefined();
  }
  expect(screen.getByRole('checkbox', { name: '캐릭터 프롬프트 추가 모드' }).closest('[data-metadata-section]')?.getAttribute('data-metadata-section')).toBe('캐릭터 프롬프트');
  expect(screen.getByRole('checkbox', { name: '바이브 추가 모드' }).closest('[data-metadata-section]')?.getAttribute('data-metadata-section')).toBe('바이브 트랜스퍼');
  fireEvent.change(screen.getByLabelText('적용할 프리셋'), { target: { value: 'new-global' } });
  expect((screen.getByRole('checkbox', { name: '바이브 트랜스퍼' }) as HTMLInputElement).disabled).toBe(true);
  expect((screen.getByRole('checkbox', { name: '캐릭터 레퍼런스' }) as HTMLInputElement).disabled).toBe(true);
});

test.each(['시드', '해상도'])('the local %s checkbox applies only that field', async name => {
  const shared = { seed: 987 };
  session.presetShareds.set('SDImageGen', shared);
  Object.assign(scene, { resolution: 'custom', resolutionWidth: 1024, resolutionHeight: 1024 });
  await open();
  selectOnly(name);
  fireEvent.click(screen.getByRole('button', { name: '적용' }));
  await waitFor(() => expect(close).toHaveBeenCalledTimes(1));
  expect(shared.seed).toBe(name === '시드' ? 123 : 987);
  expect(scene.resolutionWidth).toBe(name === '해상도' ? 832 : 1024);
  expect(scene.resolutionHeight).toBe(name === '해상도' ? 1216 : 1024);
  expect(preset.frontPrompt).toBe('old front');
  expect(preset.uc).toBe('old uc');
});

test('external merged prompts do not pretend to have separate source sections', async () => {
  extract.mockResolvedValue({ prompt: 'merged prompt', uc: '', characterPrompts: [], vibes: [], characterReferences: [] });
  await open();
  expect(screen.queryByRole('checkbox', { name: '중간 프롬프트' })).toBeNull();
  expect(screen.queryByRole('checkbox', { name: '하위 프롬프트' })).toBeNull();
  selectOnly('통합 프롬프트');fireEvent.click(screen.getByRole('button', { name: '적용' }));
  await waitFor(() => expect(close).toHaveBeenCalled());
  expect(preset.frontPrompt).toBe('merged prompt');expect(preset.backPrompt).toBe('old back');
});

test('closing without applying leaves all prompt sections intact', async () => {
  await open();selectOnly('중간 프롬프트');fireEvent.click(screen.getByLabelText('닫기'));
  await waitFor(() => expect(close).toHaveBeenCalledTimes(1));
  expect(record.commit).not.toHaveBeenCalled();expect(confirmAsync).not.toHaveBeenCalled();
  expect(preset.frontPrompt).toBe('old front');expect(preset.backPrompt).toBe('old back');expect(scene.slots[0][0].prompt).toBe('old middle');
});

test('imports to a new project preset directly without overwriting the existing preset', async () => {
  await open();
  fireEvent.change(screen.getByLabelText('적용할 프리셋'), { target: { value: 'new-normal' } });
  selectOnly('중간 프롬프트');fireEvent.click(screen.getByRole('button', { name: '적용' }));
  await waitFor(() => expect(close).toHaveBeenCalledTimes(1));
  expect(session.addPreset).toHaveBeenCalledTimes(1);
  expect(session.selectedWorkflow).toEqual({ workflowType: 'SDImageGen', presetName: 'external image' });
  expect(session.extraPrompt).toBe('new extra');expect(scene.slots[0][0].prompt).toBe('new middle');
  expect(preset.frontPrompt).toBe('old front');expect(preset.backPrompt).toBe('old back');
  expect(confirmAsync).not.toHaveBeenCalled();expect(record.commit).toHaveBeenCalledTimes(1);
});

test('imports a global preset without a blocking confirmation or success dialog', async () => {
  await open();
  fireEvent.change(screen.getByLabelText('적용할 프리셋'), { target: { value: 'new-global' } });
  selectOnly('상위 프롬프트');fireEvent.click(screen.getByRole('button', { name: '적용' }));
  await waitFor(() => expect(close).toHaveBeenCalledTimes(1));
  expect(globalPresetService.addFromPresetAndImage).toHaveBeenCalledWith(
    expect.objectContaining({ frontPrompt: 'new front' }), 'fixture', 'external image',
  );
  expect(state.pushMessage).toHaveBeenCalledWith('"saved global" 프리셋을 글로벌로 복사했습니다.');
  expect(state.pushDialog).not.toHaveBeenCalled();expect(confirmAsync).not.toHaveBeenCalled();
  expect(session.addPreset).not.toHaveBeenCalled();expect(session.extraPrompt).toBe('old extra');
  expect(scene.slots[0][0].prompt).toBe('old middle');expect(preset.frontPrompt).toBe('old front');
});

describe('metadata model and sampling import', () => {
  beforeEach(() => {
    backend.getConfig = jest.fn(async () => ({ modelVersion: ModelVersion.V5 })) as any;
    backend.setConfig = jest.fn(async () => {}) as any;
    sessionService.configChanged = jest.fn();
    workFlowService.buildShared = jest.fn(() => ({})) as any;
    workFlowService.buildPreset = jest.fn((type: string) => ({
      type, frontPrompt: '', backPrompt: '', uc: '', steps: 28, promptGuidance: 5,
    })) as any;
    extract.mockResolvedValue({ prompt: 'style', uc: '', characterPrompts: [],
      vibes: [], characterReferences: [], steps: 17, promptGuidance: 4.5, cfgRescale: 0.35,
      sampling: 'k_euler_ancestral', naiDiagnostics: { model: 'V4.5 Full', modelVersion: ModelVersion.V4_5 },
    });
  });

  test.each(['new-normal', 'current'])('%s applies the V4.5 model with imported parameters', async target => {
    Object.assign(preset, { steps: 31, promptGuidance: 6, samplingProfileFamily: 'v5',
      samplingProfiles: { v5: { steps: 31 }, v4_5: { steps: 24 } } });
    await open();
    fireEvent.change(screen.getByLabelText('적용할 프리셋'), { target: { value: target } });
    expect((screen.getByLabelText('모델·공통 설정') as HTMLInputElement).disabled).toBe(false);
    fireEvent.click(screen.getByRole('button', { name: '적용' }));
    await waitFor(() => expect(close).toHaveBeenCalled());
    expect(backend.setConfig).toHaveBeenCalledWith(expect.objectContaining({ modelVersion: ModelVersion.V4_5 }));
    const applied = target === 'current' ? preset : (session.addPreset as jest.Mock).mock.calls[0][0];
    activatePresetSamplingFamily(applied, 'v4_5');
    expect(applied).toMatchObject({ steps: 17, promptGuidance: 4.5, cfgRescale: 0.35, samplingProfileFamily: 'v4_5' });
    expect(preset.samplingProfiles.v5.steps).toBe(31);
  });

  test('unchecked model import leaves global model unchanged', async () => {
    await open();
    fireEvent.click(screen.getByLabelText('모델·공통 설정'));
    fireEvent.click(screen.getByRole('button', { name: '적용' }));
    await waitFor(() => expect(close).toHaveBeenCalled());
    expect(backend.setConfig).not.toHaveBeenCalled();
    expect(preset.steps).toBe(17);
  });

  test('saving to the global library does not change the active model', async () => {
    await open();
    fireEvent.change(screen.getByLabelText('적용할 프리셋'), { target: { value: 'new-global' } });
    expect((screen.getByLabelText('모델·공통 설정') as HTMLInputElement).disabled).toBe(true);
    fireEvent.click(screen.getByRole('button', { name: '적용' }));
    await waitFor(() => expect(close).toHaveBeenCalled());
    expect(backend.setConfig).not.toHaveBeenCalled();
  });
});

test('section masks preserve source text and handle folded destinations and selected empty fields', () => {
  const selected = { front: false, extra: false, middle: true, back: false };
  const opts = { targetType: 'SDImageGen', placeExtra: true, middle: 'fold' } as const;
  expect(planSelectedPromptImport('merged', source, opts, selected)).toEqual({ split: true, backPrompt: 'new middle' });
  expect(planSelectedPromptImport('merged', source, { ...opts, placeExtra: false }, { ...selected, middle: false, extra: true }))
    .toEqual({ split: true, frontPrompt: 'new extra' });
  expect(planSelectedPromptImport('merged', { ...source, backPrompt: '' }, opts, { ...selected, middle: false, back: true }))
    .toEqual({ split: true, backPrompt: '' });
  expect(source.frontPrompt).toBe('new front');expect(source.middlePrompt).toBe('new middle');
});

test('finishes loading when the image has no generation metadata', async () => {
  extract.mockResolvedValue(undefined);
  render(<ExternalImageView image="plain-image" onClose={close} />);
  await screen.findByText('이 이미지에는 불러올 생성 정보가 없습니다.');
  expect(screen.queryByText('메타데이터를 추출하는 중...')).toBeNull();
  expect((screen.getByRole('button', { name: '적용' }) as HTMLButtonElement).disabled).toBe(true);
  expect(document.querySelector('[data-metadata-image] img')).toBeTruthy();
  expect(document.querySelector('[data-metadata-generation]')).toBeNull();
});

test('places a full-width image before import options and merges generation facts beside prompts', async () => {
  extract.mockResolvedValue({
    prompt: 'positive prompt', uc: 'negative prompt', characterPrompts: [], vibes: [], characterReferences: [],
    seed: 321, steps: 20, promptGuidance: 5, cfgRescale: 0.6, sampling: 'k_euler_ancestral', noiseSchedule: 'karras',
    naiDiagnostics: { model: 'V5 Full', modelHash: 'MODEL_HASH', requestType: 'PromptGenerateRequest', metadataVersion: 1, transparentBackground: true },
    resolution: { width: 1024, height: 1024 },
  });
  await open();
  const image = document.querySelector('[data-metadata-image]')!;
  const options = document.querySelector('[data-metadata-options]')!;
  const details = document.querySelector('[data-metadata-preview]')!;
  expect(image.compareDocumentPosition(options) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  expect(options.compareDocumentPosition(details) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  const info = screen.getByRole('complementary', { name: '생성 정보' });
  expect(details.contains(info)).toBe(true);
  expect(within(info).getByText('V5 Full')).toBeTruthy();
  expect(within(info).getByText('MODEL_HASH')).toBeTruthy();
  expect(within(info).getByText('스텝')).toBeTruthy();
  expect(within(info).getByText('20')).toBeTruthy();
  expect(within(info).getByText('321')).toBeTruthy();
  expect(within(info).getByText('1024 × 1024')).toBeTruthy();
  expect(within(info).getAllByText('노이즈 스케줄')).toHaveLength(1);
  expect(screen.queryByText('NAI 생성 정보')).toBeNull();
  expect(document.querySelector('[data-metadata-prompts] [data-metadata-parameters]')).toBeNull();
});

test('ignores late metadata from the previous image', async () => {
  let finishOld!: (value: any) => void;
  extract.mockImplementationOnce(() => new Promise(resolve => { finishOld = resolve; }));
  const view = render(<ExternalImageView image="old-image" onClose={close} />);
  extract.mockResolvedValueOnce(undefined);
  view.rerender(<ExternalImageView image="new-image" onClose={close} />);
  await screen.findByText('이 이미지에는 불러올 생성 정보가 없습니다.');
  finishOld({ prompt: 'stale prompt', uc: '', characterPrompts: [] });
  await waitFor(() => expect(screen.queryByText('stale prompt')).toBeNull());
  expect(screen.queryByLabelText('적용할 프리셋')).toBeNull();
});

test('shows a terminal failure instead of an endless loading message', async () => {
  extract.mockRejectedValue(new Error('broken image'));
  render(<ExternalImageView image="broken-image" onClose={close} />);
  await screen.findByRole('alert');
  expect(screen.queryByText('메타데이터를 추출하는 중...')).toBeNull();
});

test('uses the image pixels as a vibe without requiring or applying metadata', async () => {
  extract.mockResolvedValue(undefined);
  render(<ExternalImageView image="plain-image" onClose={close} />);
  await screen.findByText('이 이미지에는 불러올 생성 정보가 없습니다.');
  fireEvent.click(screen.getByRole('button', { name: '바이브로 추가' }));
  await waitFor(() => expect(appendImage).toHaveBeenCalledWith(session, 'plain-image', 'vibe', 'v4.5', expect.any(Object)));
  expect((screen.getByRole('button', { name: '바이브 추가됨' }) as HTMLButtonElement).disabled).toBe(true);
  expect(preset.frontPrompt).toBe('old front');
  expect(close).not.toHaveBeenCalled();
});

test('adds a reference and opens I2I while metadata is absent', async () => {
  extract.mockResolvedValue(undefined);
  createI2I.mockResolvedValueOnce({ name: 'imported' });
  render(<ExternalImageView image="plain-image" onClose={close} />);
  await screen.findByText('이 이미지에는 불러올 생성 정보가 없습니다.');
  fireEvent.click(screen.getByRole('button', { name: '레퍼런스로 추가' }));
  await waitFor(() => expect(appendImage).toHaveBeenCalledWith(session, 'plain-image', 'reference', 'v4.5', expect.any(Object)));
  await waitFor(() => expect((screen.getByRole('button', { name: 'I2I 편집' }) as HTMLButtonElement).disabled).toBe(false));
  fireEvent.click(screen.getByRole('button', { name: 'I2I 편집' }));
  await screen.findByText('I2I editor fixture');
  expect(createI2I).toHaveBeenCalledWith(session, 'plain-image', undefined, { scene: undefined, path: undefined });
  fireEvent.click(screen.getByRole('button', { name: '편집 마치기' }));
  await screen.findByText('이 이미지에는 불러올 생성 정보가 없습니다.');
  expect(close).not.toHaveBeenCalled();
});

test('optional 1MP resize changes the actual I2I input while retaining original generation metadata', async () => {
  imageDimensions.mockResolvedValue({ width: 3840, height: 2160 });
  const metadata = { prompt: 'original prompt', uc: 'original negative', characterPrompts: [] };
  extract.mockResolvedValue(metadata);
  render(<ExternalImageView image="original-large-pixels" onClose={close} />);
  const checkbox = await screen.findByRole('checkbox', { name: /사이즈 축소/ });
  expect((checkbox as HTMLInputElement).checked).toBe(false);
  expect(checkbox.closest('label')?.textContent).toContain('3840 × 2160 → 1344 × 768');
  fireEvent.click(checkbox);
  fireEvent.click(screen.getByRole('button', { name: 'I2I 편집' }));
  await waitFor(() => expect(createI2I).toHaveBeenCalledWith(session, 'resized-pixels', metadata, { scene: undefined, path: undefined }));
  expect(resizeImage).toHaveBeenCalledWith('original-large-pixels', { width: 1344, height: 768 });
});

test('leaving 1MP resize unchecked keeps the imported input untouched', async () => {
  imageDimensions.mockResolvedValue({ width: 3840, height: 2160 });
  extract.mockResolvedValue(undefined);
  render(<ExternalImageView image="original-large-pixels" onClose={close} />);
  await screen.findByRole('checkbox', { name: /사이즈 축소/ });
  fireEvent.click(screen.getByRole('button', { name: 'I2I 편집' }));
  await waitFor(() => expect(createI2I).toHaveBeenCalledWith(session, 'original-large-pixels', undefined, { scene: undefined, path: undefined }));
  expect(resizeImage).not.toHaveBeenCalled();
});

test('normal sized images do not offer a redundant shrink operation', async () => {
  extract.mockResolvedValue(undefined);
  render(<ExternalImageView image="normal-pixels" onClose={close} />);
  await screen.findByText('이 이미지에는 불러올 생성 정보가 없습니다.');
  expect(screen.queryByRole('checkbox', { name: /사이즈 축소/ })).toBeNull();
});
