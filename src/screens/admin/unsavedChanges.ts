import { useEffect } from 'react';

// 관리자 웹에서 저장하지 않은 입력을 지켜요
// 콘솔은 Slot으로 화면을 바꿔서 화면 이동을 막는 내비게이션 기능을 쓸 수 없어요
// 그래서 입력 화면이 "바뀐 내용 있음"을 알리면, 메뉴·링크는 이동 전에 confirmLeaveUnsaved로 묻고
// 새로고침·탭 닫기는 브라우저의 beforeunload 확인 창으로 막아요

export const UNSAVED_LEAVE_MESSAGE =
  '저장하지 않은 내용이 있어요.\n이 화면을 나가면 입력한 내용이 사라져요. 나갈까요?';

// 바뀐 내용이 있는 입력 화면 수 (보통 0 또는 1)
let unsavedScreens = 0;

type BeforeUnloadLike = { preventDefault: () => void; returnValue?: unknown };

function getWindow() {
  return typeof window !== 'undefined' && typeof window.addEventListener === 'function'
    ? window
    : null;
}

/** 바뀐 내용이 있는 동안 화면을 떠나기 전에 확인하게 해요 */
export function useUnsavedChangesGuard(changed: boolean) {
  useEffect(() => {
    if (!changed) return;
    unsavedScreens += 1;
    const target = getWindow();
    const onBeforeUnload = (event: BeforeUnloadLike) => {
      // 브라우저가 자기 문구로 "사이트에서 나가시겠어요?"를 띄워요
      event.preventDefault();
      event.returnValue = '';
    };
    target?.addEventListener('beforeunload', onBeforeUnload);
    return () => {
      unsavedScreens -= 1;
      target?.removeEventListener('beforeunload', onBeforeUnload);
    };
  }, [changed]);
}

/** 바뀐 내용이 있으면 나갈지 묻고, 나가도 되면 true를 돌려줘요 */
export function confirmLeaveUnsaved() {
  if (unsavedScreens === 0) return true;
  if (typeof window === 'undefined' || typeof window.confirm !== 'function') return true;
  return window.confirm(UNSAVED_LEAVE_MESSAGE);
}
