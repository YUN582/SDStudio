import type { ReactNode } from 'react';
import { FaEraser, FaImages, FaMagic, FaPalette, FaPenNib, FaPencilAlt, FaRegSmile, FaSearchPlus, FaTextHeight } from 'react-icons/fa';
import { workFlowService } from '../models';
import { oneTimeFlows } from '../models/workflows/OneTimeFlows';
import { ActionIcon } from './ActionIcon';
import ModalOverlay, { DIALOG_SECONDARY_BTN } from './ModalOverlay';

export type QuickVariantFlow = (typeof oneTimeFlows)[number];

export interface VariantUpscaleOption {
  label: string;
  title: string;
  disabled: boolean;
  onRun: () => void;
}

interface Props {
  isOpen: boolean;
  path: string;
  imageCount?: number;
  busy: boolean;
  upscale?: VariantUpscaleOption;
  onWork?: (type: string) => void;
  onQuick: (flow: QuickVariantFlow) => void;
  onClose: () => void;
}

export function ImageVariantChoices({
  isOpen,
  path,
  imageCount = 1,
  busy,
  upscale,
  onWork,
  onQuick,
  onClose,
}: Props) {
  const descriptions: Record<string, string> = {
    SDInpaint: '마스크가 없으면 I2I로 생성',
    SDI2I: '강도·노이즈를 직접 설정',
    SDMirror: '좌우 확장·복제 설정',
    Augment: '감정·색칠 등 변형 설정',
  };
  const filename = path.split('/').pop() ?? '';
  const quickLabels: Record<string, { label: string; icon: ReactNode }> = {
    '배경제거': { label: '배경 제거', icon: <FaEraser /> },
    '이미지 앤핸스': { label: '이미지 향상', icon: <FaMagic /> },
    '이미지 투 이미지': { label: 'I2I', icon: <FaImages /> },
    '컬러라이즈': { label: '채색', icon: <FaPalette /> },
    '감정': { label: '감정 변경', icon: <FaRegSmile /> },
    '글자제거': { label: '글자 제거', icon: <FaTextHeight /> },
    '스케치화': { label: '스케치', icon: <FaPencilAlt /> },
    '라인아트화': { label: '선화', icon: <FaPenNib /> },
  };

  return (
    <ModalOverlay
      isOpen={isOpen}
      onClose={onClose}
      title="이미지 변형"
      size="m"
      footer={
        <button
          type="button"
          className={DIALOG_SECONDARY_BTN}
          onClick={onClose}
        >
          취소
        </button>
      }
    >
      <div
        className="sds-variant-choices"
        aria-label="이미지 변형 방법"
        aria-busy={busy}
      >
        {filename && (
          <p className="text-sub sds-variant-source" title={path}>
            {imageCount > 1 ? `선택 이미지 ${imageCount}장` : filename}
          </p>
        )}
        {onWork && <div className="sds-variant-section">
          <h4>편집 작업</h4>
          <p className="text-sub">설정을 조절하며 작업합니다.</p>
          <div className="sds-variant-options sds-variant-workflows">
            {workFlowService.i2iFlows.map((flow) => {
              const isInpaint = flow.getType() === 'SDInpaint';
              return (
                <button
                  type="button"
                  key={flow.getType()}
                  data-variant-workflow={flow.getType()}
                  className={
                    'sds-variant-work' +
                    (isInpaint ? ' sds-variant-work-primary' : '')
                  }
                  disabled={busy}
                  onClick={() => onWork(flow.getType())}
                >
                  <span className="sds-variant-work-title">
                    {isInpaint && <ActionIcon id="inpaint" size={13} />}
                    {isInpaint ? '인페인트 · I2I' : flow.def.title}
                  </span>
                  <span className="text-sub sds-variant-description">
                    {descriptions[flow.getType()] || '설정을 열어 이미지 변형'}
                  </span>
                </button>
              );
            })}
          </div>
        </div>}
        <div className="sds-variant-section">
          <h4>빠른 변형</h4>
          <p className="text-sub">선택한 변형을 생성 대기열에 추가합니다.</p>
          <div className="sds-variant-options sds-variant-quick">
            {upscale && <button
              type="button"
              data-variant-upscale=""
              className="sds-variant-work"
              title={upscale.title}
              disabled={busy || upscale.disabled}
              onClick={upscale.onRun}
            >
              <span className="sds-variant-work-title">
                <FaSearchPlus size={13} />
                {upscale.label}
              </span>
              <span className="text-sub sds-variant-description">
                {upscale.title}
              </span>
            </button>}
            {oneTimeFlows.map((flow) => (
              <button
                type="button"
                key={flow.text}
                className="sds-variant-work"
                disabled={busy}
                onClick={() => onQuick(flow)}
              >
                <span className="sds-variant-work-title">
                  {quickLabels[flow.text]?.icon ?? <FaMagic />}
                  {quickLabels[flow.text]?.label ?? flow.text}
                </span>
              </button>
            ))}
          </div>
        </div>
        {busy && (
          <p role="status" className="text-sub">
            처리 중…
          </p>
        )}
      </div>
    </ModalOverlay>
  );
}
