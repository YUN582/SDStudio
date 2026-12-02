jest.mock('..', () => ({ workFlowService: {} }));

import { detachCharacterPresetLink } from '../characterPresetLink';
import { ReferenceItem, VibeItem } from '../types';

describe('캐릭터 프리셋 연결 해제', () => {
  test('현재 프롬프트·바이브·레퍼런스는 유지하고 대상 출처만 지운다', () => {
    const keepVibe = VibeItem.fromJSON({
      path: 'keep.png',
      info: 1,
      strength: 0.5,
      fromPreset: 'Other',
    });
    const linkedVibe = VibeItem.fromJSON({
      path: 'linked.png',
      info: 0.8,
      strength: 0.6,
      fromPreset: 'Hero',
    });
    const linkedReference = ReferenceItem.fromJSON({
      path: 'reference.png',
      info: 1,
      strength: 0.7,
      fidelity: 0.9,
      referenceType: 'character',
      fromPreset: 'Hero',
    });
    const shared = {
      vibes: [keepVibe, linkedVibe],
      characterReferences: [linkedReference],
      characterPrompts: [
        {
          id: 'hero',
          prompt: 'hero prompt',
          uc: 'hero uc',
          position: { x: 0.2, y: 0.8 },
          enabled: false,
          fromPreset: 'Hero',
          order: 3,
        },
      ],
    };

    const localPreset = { fromGlobalId: 'global-hero', fromGlobalRev: 7 };

    expect(detachCharacterPresetLink(shared, 'Hero', localPreset)).toBe(true);
    expect(shared.vibes.map((item) => [item.path, item.fromPreset])).toEqual([
      ['keep.png', 'Other'],
      ['linked.png', undefined],
    ]);
    expect(shared.vibes[0]).toBe(keepVibe);
    expect(shared.vibes[1]).toBeInstanceOf(VibeItem);
    expect(shared.characterReferences[0]).toBeInstanceOf(ReferenceItem);
    expect(shared.characterReferences[0].fromPreset).toBeUndefined();
    expect(shared.characterPrompts[0]).toEqual({
      id: 'hero',
      prompt: 'hero prompt',
      uc: 'hero uc',
      position: { x: 0.2, y: 0.8 },
      enabled: false,
      fromPreset: undefined,
      order: 3,
    });
    expect(localPreset).toEqual({ fromGlobalId: '', fromGlobalRev: 0 });
  });

  test('연결된 항목이 없으면 배열을 바꾸지 않는다', () => {
    const vibe = VibeItem.fromJSON({
      path: 'manual.png',
      info: 1,
      strength: 0.5,
    });
    const shared = {
      vibes: [vibe],
      characterReferences: [] as ReferenceItem[],
      characterPrompts: [],
    };
    const originalVibes = shared.vibes;

    expect(detachCharacterPresetLink(shared, 'Hero')).toBe(false);
    expect(shared.vibes).toBe(originalVibes);
  });
});
