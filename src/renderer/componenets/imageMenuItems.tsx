import type { ComponentProps, ReactNode } from 'react';
import { Item, ItemParams, Separator, Submenu } from 'react-contexify';
import { FaExpand, FaExchangeAlt, FaFolderOpen, FaImage, FaImages, FaShareSquare, FaThLarge } from 'react-icons/fa';
import { ActionIcon } from './ActionIcon';
import { MenuItemLabel } from './ContextMenuList';

type ImageMenuKind = 'gallery' | 'image' | 'history';

/** Return direct menu children so react-contexify can pass the clicked image to every item. */
export function imageMenuItems({
  kind,
  onClick,
  mobile,
  canUseVibe,
  canUseReference,
}: {
  kind: ImageMenuKind;
  onClick: (params: ItemParams<any>) => void;
  mobile: boolean;
  canUseVibe: boolean;
  canUseReference: boolean;
}) {
  const history = kind === 'history';
  const single = ({ props }: { props?: any }) => kind !== 'gallery' || props?.ctx?.path?.length === 1;
  const label = (text: string, icon: ReactNode) => <MenuItemLabel icon={icon}>{text}</MenuItemLabel>;
  const row = (id: string, text: string, icon: ReactNode, options = {}) => (
    <Item key={id} id={id} onClick={onClick} {...options}>{label(text, icon)}</Item>
  );
  const icon = (id: ComponentProps<typeof ActionIcon>['id']) => <ActionIcon id={id} size={14} />;

  return [
    ...(!mobile ? [row('clipboard', '이미지 복사', icon('copy'))] : []),
    ...(!history ? [
      row('duplicate', '이미지 복제', icon('duplicate')),
      row('copy', '다른 씬으로 복사', <FaShareSquare size={14} />),
    ] : []),
    row('download', '이미지 다운로드', icon('download')),
    ...(kind === 'gallery' ? [row('export-images', '이미지 내보내기', icon('export'))] : []),
    <Separator key="file-edit" />,
    ...(!mobile ? [row('image-edit', '이미지 편집', icon('edit'), { hidden: (params: ItemParams<any>) => !single(params) })] : []),
    row('transform', '이미지 변형', <FaExchangeAlt size={14} />),
    row('fav', '즐겨찾기 전환', icon('favorite')),
    <Submenu key="image-use" label={label('참조 이미지로 사용', <FaImages size={14} />)}>
      <Item id="add-reference" onClick={onClick} disabled={!canUseReference} title={canUseReference ? '현재 프로젝트의 레퍼런스에 추가' : '현재 모델 또는 생성 설정에서 지원하지 않습니다.'}>
        {label('레퍼런스에 추가', icon('character-presets'))}
      </Item>
      <Item id="add-vibe" onClick={onClick} disabled={!canUseVibe} title={canUseVibe ? '현재 프로젝트의 바이브 트랜스퍼에 추가' : '현재 모델 또는 생성 설정에서 지원하지 않습니다.'}>
        {label('바이브 트랜스퍼에 추가', <FaImages size={14} />)}
      </Item>
    </Submenu>,
    <Separator key="edit-navigation" />,
    ...(history ? [
      row('open-image', '이미지로 이동', <FaExpand size={14} />, { hidden: ({ props }: ItemParams<any>) => !props?.ctx?.onOpenImage }),
      row('goto-scene', '씬으로 이동', icon('scene-find')),
    ] : []),
    ...(kind !== 'image' ? [row('open-grid', '이미지 그리드로 이동', <FaThLarge size={14} />, {
      hidden: ({ props }: ItemParams<any>) => kind === 'gallery' && !props?.ctx?.openGrid,
    })] : []),
    ...(!mobile ? [
      row('open-viewer', '이미지 뷰어에서 열기', <FaImage size={14} />, { hidden: (params: ItemParams<any>) => !single(params) }),
      row('reveal', '파일 탐색기에서 열기', <FaFolderOpen size={14} />),
    ] : []),
    row('metadata', '메타 정보 보기', icon('gen-settings'), { hidden: (params: ItemParams<any>) => !single(params) }),
    <Separator key="navigation-library" />,
    <Submenu key="library" label={label('라이브러리에 추가', icon('global-presets'))} disabled={(params) => !single(params)}>
      <Item id="save-global" onClick={onClick}>{label('글로벌 프리셋 추가', icon('global-presets'))}</Item>
      <Item id="save-character" onClick={onClick}>{label('캐릭터 프리셋 추가', icon('character-presets'))}</Item>
      <Item id="save-artist" onClick={onClick}>{label('작가 라이브러리 추가', icon('artist'))}</Item>
    </Submenu>,
    <Separator key="library-delete" />,
    row('delete', '이미지 삭제', icon('delete')),
  ];
}
