import * as fs from 'fs';
import * as path from 'path';

const read = (name: string) =>
  fs.readFileSync(path.join(__dirname, '../../componenets', name), 'utf8');

describe('캐릭터 프롬프트 카드 조작', () => {
  test('화살표 대신 드래그 손잡이와 놓을 자리 피드백을 쓴다', () => {
    const src = read('PreSetEdtior.tsx');
    expect(src).toContain('const DraggableCharacterPromptCard');
    expect(src).toContain('<FaGripVertical size={13} />');
    expect(src).toContain("isOver ? ' card-drop-target' : ''");
    expect(src).not.toContain('FaArrowUp');
    expect(src).not.toContain('FaArrowDown');
  });

  test('잠금은 연결만 끊고, 제거는 빨간 X 아이콘으로 유지한다', () => {
    const editor = read('PreSetEdtior.tsx');
    const release = read('PresetReleaseButton.tsx');
    expect(editor).toContain('appState.detachAppliedCharacterPreset(');
    expect(editor).toContain('글로벌 연동 해제 — 현재 프롬프트·바이브·레퍼런스 유지');
    expect(release).toContain(
      'className="icon-button back-red flex-none w-7 h-7"',
    );
    expect(release).not.toContain('InlineLabel');
  });
});
