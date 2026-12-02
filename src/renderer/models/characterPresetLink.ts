import { CharacterPrompt, ReferenceItem, VibeItem } from './types';

interface CharacterPresetLinkState {
  vibes?: VibeItem[];
  characterReferences?: ReferenceItem[];
  characterPrompts?: CharacterPrompt[];
}

interface GlobalCharacterPresetOrigin {
  fromGlobalId?: string;
  fromGlobalRev?: number;
}

/**
 * Keep the current applied preset snapshot while removing its live origin tag.
 * Untagged items become ordinary, editable project settings.
 */
export function detachCharacterPresetLink(
  shared: CharacterPresetLinkState,
  presetName: string,
  localPreset?: GlobalCharacterPresetOrigin,
): boolean {
  let changed = false;

  if ((shared.vibes || []).some((item) => item.fromPreset === presetName)) {
    shared.vibes = (shared.vibes || []).map((item) =>
      item.fromPreset === presetName
        ? VibeItem.fromJSON({ ...item.toJSON(), fromPreset: undefined })
        : item,
    );
    changed = true;
  }

  if (
    (shared.characterReferences || []).some(
      (item) => item.fromPreset === presetName,
    )
  ) {
    shared.characterReferences = (shared.characterReferences || []).map(
      (item) =>
        item.fromPreset === presetName
          ? ReferenceItem.fromJSON({
              ...item.toJSON(),
              fromPreset: undefined,
            })
          : item,
    );
    changed = true;
  }

  if (
    (shared.characterPrompts || []).some(
      (item) => item.fromPreset === presetName,
    )
  ) {
    shared.characterPrompts = (shared.characterPrompts || []).map((item) =>
      item.fromPreset === presetName
        ? { ...item, fromPreset: undefined }
        : item,
    );
    changed = true;
  }

  if (localPreset && (localPreset.fromGlobalId || localPreset.fromGlobalRev)) {
    localPreset.fromGlobalId = '';
    localPreset.fromGlobalRev = 0;
    changed = true;
  }

  return changed;
}
