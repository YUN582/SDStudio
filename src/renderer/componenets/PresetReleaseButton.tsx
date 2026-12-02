// 캐릭터 프롬프트 카드(PreSetEdtior 캐릭터 편집 창)의 프리셋 해제 버튼 — 별도 파일은 테스트에서 단독 렌더하기 위함.
import React from 'react';
import { FaTimes } from 'react-icons/fa';
import { appState } from '../models/AppService';
import Tooltip from './Tooltip';

// 적용 프리셋과 그 연결 항목을 제거하는 파괴 동작은 작은 빨간 X 한 개로 통일한다.
export const PresetReleaseButton = ({ presetName }: { presetName: string }) => {
  return (
    <Tooltip content={`${presetName} 프리셋 해제 — 연결된 바이브/레퍼런스 함께 제거`}>
      <button
        type="button"
        className="icon-button back-red flex-none w-7 h-7"
        aria-label={`${presetName} 프리셋 해제`}
        onClick={() => appState.removeAppliedCharacterPreset(presetName)}
      >
        <FaTimes size={13} />
      </button>
    </Tooltip>
  );
};
