import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import * as Haptics from 'expo-haptics';
import { KeyboardChatScrollView, KeyboardStickyView } from 'react-native-keyboard-controller';
import {
  ActivityIndicator,
  Animated,
  FlatList,
  Keyboard,
  Platform,
  Pressable,
  Text,
  TextInput,
  View,
  type ListRenderItem,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  type ScrollViewProps,
} from 'react-native';
import {
  AlertCircleIcon,
  BellIcon,
  BellOffIcon,
  ChevronIcon,
  CopyIcon,
  DeletedIcon,
  LeaveIcon,
  MoreIcon,
  SendIcon,
  TrashIcon,
} from '@/components/icons';
import { BottomSheet, Switch, Toast, useToast } from '@/components/ui';
import { useTween } from '@/hooks/useTween';
import { color as C, duration, easing, layout, radius, shadowCompat, space, text } from '@/theme';
import { ChatAvatar } from './ChatAvatar';
import { ChatConfirmDialog, ChatMenuDivider, ChatMenuRow } from './ChatMenu';
import { useEnter, useReducedMotion } from './motion';
import {
  chatDayKey,
  formatChatClock,
  formatChatDay,
  isSameChatMinute,
  type ChatField,
  type ChatMessage,
} from './chatModel';
import type { ChatLoadStatus } from './useChatRooms';

type Props = {
  partner?: string;
  partnerField?: ChatField;
  partnerImageUrl?: string | null;
  partnerGone?: boolean; // 상대가 탈퇴해서 메시지를 보낼 수 없어요
  accent?: string;
  messages: ChatMessage[];
  status?: ChatLoadStatus;
  hasOlder?: boolean;
  loadingOlder?: boolean;
  onLoadOlder?: () => void;
  onReload?: () => void;
  onBack?: () => void;
  onCopy?: (text: string) => void | Promise<unknown>;
  onSend?: (text: string) => void;
  onRetrySend?: (id: string) => void;
  onDiscard?: (id: string) => void;
  onDelete?: (id: string) => Promise<void>;
  onLeave?: () => Promise<void>;
  onMuteChange?: (muted: boolean) => void;
  topInset?: number;
  bottomInset?: number;
};

type SheetKind = null | 'more' | 'msg' | 'failed';
type ConfirmKind = null | 'leave' | 'del';
type MessageRow =
  | { type: 'day'; key: string; label: string }
  | { type: 'msg'; key: string; m: ChatMessage; first: boolean; last: boolean };

const CHAT_MESSAGE_MAX_LENGTH = 2000;
const LOAD_OLDER_THRESHOLD = 240;
const NEAR_BOTTOM_THRESHOLD = 120;
const MAINTAIN_VISIBLE_CONTENT_POSITION = { minIndexForVisible: 0 };

export default function ChatRoomScreen({
  partner = '',
  partnerField = '기획',
  partnerImageUrl,
  partnerGone = false,
  accent = C.brand,
  messages,
  status = 'ready',
  hasOlder = false,
  loadingOlder = false,
  onLoadOlder,
  onReload,
  onBack,
  onCopy,
  onSend,
  onRetrySend,
  onDiscard,
  onDelete,
  onLeave,
  onMuteChange,
  topInset = 0,
  bottomInset = 0,
}: Props) {
  const [fresh, setFresh] = useState('');
  const [swapped, setSwapped] = useState('');
  const [draft, setDraft] = useState('');
  const [sheet, setSheet] = useState<SheetKind>(null);
  const [confirm, setConfirm] = useState<ConfirmKind>(null);
  const pendingConfirm = useRef<ConfirmKind>(null);
  const [target, setTarget] = useState('');
  const [muted, setMuted] = useState(false);
  const [composerHeight, setComposerHeight] = useState(0);
  const toast = useToast();
  const handleSheetDismiss = useCallback(() => {
    setConfirm(pendingConfirm.current);
    pendingConfirm.current = null;
  }, [setConfirm]);
  const scroll = useRef<FlatList<MessageRow>>(null);
  const shouldScrollToEnd = useRef(true);
  // 마지막으로 스크롤했을 때 목록 끝까지 남은 거리 (키보드에 가려진 만큼은 빼고 센 값이에요)
  const distanceToEnd = useRef(0);
  // 키보드가 열려서 목록 아래에 생긴 여백. 닫혀 있으면 0
  const keyboardInset = useRef(0);
  const lastMessageId = useRef<string | undefined>(undefined);
  const mountedRef = useRef(true);
  useEffect(
    () => () => {
      mountedRef.current = false;
    },
    [],
  );

  useEffect(() => {
    const latest = messages[messages.length - 1];
    const previous = lastMessageId.current;
    lastMessageId.current = latest?.id;
    if (!latest || latest.id === previous) return;
    if (previous === undefined) {
      shouldScrollToEnd.current = true;
      return;
    }
    const nearBottom = distanceToEnd.current + keyboardInset.current < NEAR_BOTTOM_THRESHOLD;
    if (latest.who === 'me' || nearBottom) shouldScrollToEnd.current = true;
    setFresh(latest.id);
  }, [messages]);

  const send = () => {
    const text = draft.trim();
    if (!text || status !== 'ready') return;
    setDraft('');
    onSend?.(text);
  };

  const handleScroll = useCallback(
    (event: NativeSyntheticEvent<NativeScrollEvent>) => {
      const { contentOffset, contentSize, layoutMeasurement } = event.nativeEvent;
      distanceToEnd.current = contentSize.height - contentOffset.y - layoutMeasurement.height;
      if (contentOffset.y < LOAD_OLDER_THRESHOLD && hasOlder && !loadingOlder) onLoadOlder?.();
    },
    [hasOlder, loadingOlder, onLoadOlder],
  );

  const scrollToEnd = () => {
    // FlatList의 scrollToEnd는 키보드 여백을 몰라서 마지막 메시지가 키보드 뒤에 남아요
    // 키보드가 열려 있으면 여백까지 아는 안쪽 스크롤뷰로 내려요
    if (keyboardInset.current > 0) {
      scroll.current?.getNativeScrollRef()?.scrollToEnd({ animated: false });
      return;
    }
    scroll.current?.scrollToEnd({ animated: false });
  };

  // 키보드가 열리면 입력창은 키보드에 이만큼 겹쳐 내려와서, 메시지도 같은 만큼 덜 올려요
  const keyboardOffset = Math.max(bottomInset - 6, 0);
  // 키보드가 열리면 입력창과 함께 메시지도 올라가서 가려지지 않아요
  const renderScrollComponent = useCallback(
    (props: ScrollViewProps) => (
      <KeyboardChatScrollView
        {...props}
        offset={keyboardOffset}
        onContentInsetChange={({ bottom }) => {
          keyboardInset.current = bottom;
        }}
      />
    ),
    [keyboardOffset],
  );

  const rows = useMemo(() => {
    const result: MessageRow[] = [];
    messages.forEach((m, i) => {
      const prev = messages[i - 1],
        next = messages[i + 1];
      const day = chatDayKey(m.at);
      if (!prev || chatDayKey(prev.at) !== day) {
        result.push({ type: 'day', key: `day:${day}`, label: formatChatDay(m.at) });
      }
      const same = (a?: ChatMessage) =>
        !!a &&
        a.who === m.who &&
        isSameChatMinute(a.at, m.at) &&
        a.sendState === undefined &&
        m.sendState === undefined;
      result.push({ type: 'msg', key: m.id, m, first: !same(prev), last: !same(next) });
    });
    return result;
  }, [messages]);

  const empty = draft.trim() === '' || status !== 'ready';
  const targetMsg = messages.find((m) => m.id === target);

  const messagesRef = useRef(messages);
  useEffect(() => {
    messagesRef.current = messages;
  }, [messages]);

  const openMsgMenu = useCallback((id: string) => {
    const message = messagesRef.current.find((m) => m.id === id);
    if (!message || message.sendState === 'sending') return;
    Keyboard.dismiss();
    setTarget(id);
    setSheet(message.sendState === 'failed' ? 'failed' : 'msg');
    if (Platform.OS === 'android') {
      void Haptics.performAndroidHapticsAsync(Haptics.AndroidHaptics.Long_Press);
      return;
    }
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  }, []);

  const renderMessage = useCallback<ListRenderItem<MessageRow>>(
    ({ item }) =>
      item.type === 'day' ? (
        <DayLabel label={item.label} />
      ) : (
        <ChatMessageRow
          message={item.m}
          first={item.first}
          last={item.last}
          isFresh={item.m.id === fresh}
          partner={partner}
          partnerField={partnerField}
          partnerImageUrl={partnerImageUrl}
          accent={accent}
          swapped={item.m.id === swapped}
          onOpenMenu={openMsgMenu}
        />
      ),
    [accent, fresh, openMsgMenu, partner, partnerField, partnerImageUrl, swapped],
  );

  return (
    <View style={{ flex: 1, backgroundColor: C.surface }}>
      <View style={{ height: topInset }} />

      <View
        style={{
          height: layout.appHeaderHeight,
          flexDirection: 'row',
          alignItems: 'center',
          gap: space[1.5],
          paddingRight: space[2],
          paddingLeft: space[1.5],
          borderBottomWidth: 1,
          borderBottomColor: C.lineSoft,
        }}
      >
        <Pressable
          onPress={onBack}
          accessibilityRole="button"
          accessibilityLabel="뒤로 가기"
          style={{
            width: layout.minimumTouchTargetSize,
            height: layout.minimumTouchTargetSize,
            borderRadius: radius.control,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <ChevronIcon size={24} dir="left" />
        </Pressable>
        <ChatAvatar size={40} field={partnerField} imageUrl={partnerImageUrl} />
        <View
          style={{
            flex: 1,
            minWidth: 0,
            flexDirection: 'row',
            alignItems: 'center',
            gap: space[1.5],
            paddingLeft: space[1],
          }}
        >
          <Text numberOfLines={1} style={[text.titleMd, { color: C.ink, fontWeight: '700' }]}>
            {partner}
          </Text>
          {muted && <MutedMark />}
        </View>
        <Pressable
          onPress={() => setSheet('more')}
          accessibilityRole="button"
          accessibilityLabel="더보기"
          style={{
            width: layout.minimumTouchTargetSize,
            height: layout.minimumTouchTargetSize,
            borderRadius: radius.control,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <MoreIcon />
        </Pressable>
      </View>

      {status === 'ready' ? (
        <FlatList
          ref={scroll}
          data={rows}
          keyExtractor={(row) => row.key}
          style={{ flex: 1, backgroundColor: C.surfaceMuted }}
          contentContainerStyle={{
            paddingTop: space[2],
            paddingHorizontal: space[4],
            paddingBottom: space[4],
          }}
          renderScrollComponent={renderScrollComponent}
          maintainVisibleContentPosition={MAINTAIN_VISIBLE_CONTENT_POSITION}
          onScroll={handleScroll}
          scrollEventThrottle={100}
          onContentSizeChange={() => {
            if (!shouldScrollToEnd.current) return;
            scrollToEnd();
            shouldScrollToEnd.current = false;
          }}
          keyboardDismissMode="interactive"
          showsVerticalScrollIndicator={false}
          ListHeaderComponent={
            loadingOlder ? (
              <View style={{ alignItems: 'center', paddingVertical: space[3] }}>
                <ActivityIndicator color={C.textMuted} />
              </View>
            ) : undefined
          }
          ListEmptyComponent={
            <View style={{ alignItems: 'center', paddingTop: space[8] }}>
              <Text style={[text.body, { color: C.textMuted, fontWeight: '400' }]}>
                {partnerGone ? '주고받은 메시지가 없어요' : '첫 메시지를 보내 대화를 시작해 보세요'}
              </Text>
            </View>
          }
          renderItem={renderMessage}
        />
      ) : (
        <View
          style={{
            flex: 1,
            backgroundColor: C.surfaceMuted,
            alignItems: 'center',
            justifyContent: 'center',
            paddingHorizontal: space[8],
            gap: space[3],
          }}
        >
          {status === 'loading' ? (
            <ActivityIndicator color={C.textMuted} accessibilityLabel="메시지를 불러오는 중" />
          ) : (
            <>
              <Text style={[text.body, { color: C.textSecondary, fontWeight: '400' }]}>
                메시지를 불러오지 못했어요
              </Text>
              <Pressable
                onPress={onReload}
                accessibilityRole="button"
                style={{
                  height: layout.minimumTouchTargetSize,
                  paddingHorizontal: space[4.5],
                  borderRadius: radius.control,
                  backgroundColor: C.brandTint,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Text style={[text.bodyStrong, { color: C.brandStrong }]}>다시 시도</Text>
              </Pressable>
            </>
          )}
        </View>
      )}

      <KeyboardStickyView
        offset={{ opened: keyboardOffset }}
        onLayout={(event) => setComposerHeight(event.nativeEvent.layout.height)}
        style={{ backgroundColor: C.surface, borderTopWidth: 1, borderTopColor: C.lineSoft }}
      >
        {partnerGone ? (
          <PartnerGoneNotice bottomInset={bottomInset} />
        ) : (
          <Composer
            value={draft}
            onChange={setDraft}
            onSend={send}
            empty={empty}
            accent={accent}
            placeholder="메시지를 입력하세요"
            bottomInset={bottomInset}
          />
        )}
      </KeyboardStickyView>

      <Toast
        {...toast.props}
        bottom={Math.max(composerHeight, layout.minimumTouchTargetSize) + space[3]}
      />

      <BottomSheet
        visible={sheet === 'more'}
        onClose={() => setSheet(null)}
        onDismiss={handleSheetDismiss}
        accessibilityLabel="채팅방 메뉴"
      >
        <ChatMenuRow
          icon={<BellIcon />}
          label="채팅방 알림"
          role="switch"
          checked={!muted}
          onPress={() => {
            const m = !muted;
            setMuted(m);
            onMuteChange?.(m);
            setSheet(null);
            toast.show(m ? '이 채팅방 알림을 껐어요' : '이 채팅방 알림을 켰어요');
          }}
          right={<Switch on={!muted} accent={accent} />}
        />
        <ChatMenuDivider />
        <ChatMenuRow
          icon={<LeaveIcon />}
          label="채팅방 나가기"
          danger
          onPress={() => {
            pendingConfirm.current = 'leave';
            setSheet(null);
          }}
        />
      </BottomSheet>

      <BottomSheet
        visible={sheet === 'msg'}
        onClose={() => setSheet(null)}
        onDismiss={handleSheetDismiss}
        accessibilityLabel="메시지 메뉴"
      >
        <ChatMenuRow
          icon={<CopyIcon />}
          label="복사하기"
          onPress={async () => {
            if (!onCopy || !targetMsg?.text || targetMsg.deleted) {
              setSheet(null);
              toast.show('메시지를 복사하지 못했어요');
              return;
            }

            const message = targetMsg.text;
            setSheet(null);
            try {
              await onCopy(message);
              if (!mountedRef.current) return;
              toast.show('메시지를 복사했어요');
            } catch {
              if (!mountedRef.current) return;
              toast.show('메시지를 복사하지 못했어요');
            }
          }}
        />
        <ChatMenuRow
          icon={<TrashIcon />}
          label="삭제하기"
          danger
          onPress={() => {
            pendingConfirm.current = 'del';
            setSheet(null);
          }}
        />
      </BottomSheet>

      <BottomSheet
        visible={sheet === 'failed'}
        onClose={() => setSheet(null)}
        onDismiss={handleSheetDismiss}
        accessibilityLabel="전송 실패 메시지 메뉴"
      >
        {!partnerGone && (
          <ChatMenuRow
            icon={<SendIcon color={C.ink} />}
            label="다시 보내기"
            onPress={() => {
              setSheet(null);
              onRetrySend?.(target);
            }}
          />
        )}
        <ChatMenuRow
          icon={<TrashIcon />}
          label="삭제하기"
          danger
          onPress={() => {
            setSheet(null);
            onDiscard?.(target);
          }}
        />
      </BottomSheet>

      <ChatConfirmDialog
        visible={confirm === 'leave' || confirm === 'del'}
        title={confirm === 'del' ? '메시지를 삭제할까요?' : '채팅방을 나갈까요?'}
        body={
          confirm === 'del'
            ? partner + "님 화면에서도 '삭제된 메시지예요'로 바뀌어요."
            : '나가면 대화 내용이 내 채팅 목록에서 사라지고, 다시 볼 수 없어요.'
        }
        okLabel={confirm === 'del' ? '삭제' : '나가기'}
        onCancel={() => setConfirm(null)}
        onOk={() => {
          if (confirm === 'del') {
            const id = target;
            setSwapped(id);
            setFresh('');
            setConfirm(null);
            onDelete?.(id).catch(() => {
              if (!mountedRef.current) return;
              setSwapped('');
              toast.show('메시지를 삭제하지 못했어요');
            });
            return;
          }
          setConfirm(null);
          onLeave?.().catch(() => {
            if (mountedRef.current) toast.show('채팅방을 나가지 못했어요');
          });
        }}
      />
    </View>
  );
}

type ChatMessageRowProps = {
  message: ChatMessage;
  first: boolean;
  last: boolean;
  isFresh: boolean;
  partner: string;
  partnerField: ChatField;
  partnerImageUrl?: string | null;
  accent: string;
  swapped: boolean;
  onOpenMenu: (id: string) => void;
};

const ChatMessageRow = React.memo(function ChatMessageRow({
  message,
  first,
  last,
  isFresh,
  partner,
  partnerField,
  partnerImageUrl,
  accent,
  swapped,
  onOpenMenu,
}: ChatMessageRowProps) {
  if (message.who === 'sys') {
    return (
      <MsgIn
        on={isFresh}
        style={{ alignItems: 'center', paddingTop: space[2.5], paddingBottom: space[0.5] }}
      >
        <View
          style={{
            backgroundColor: C.lineSoft,
            borderRadius: radius.lg,
            paddingVertical: space[1.5],
            paddingHorizontal: space[3],
          }}
        >
          <Text
            style={[text.meta, { color: C.textSecondary, fontWeight: '400', textAlign: 'center' }]}
          >
            {message.text}
          </Text>
        </View>
      </MsgIn>
    );
  }

  const marginTop = first ? space[3.5] : space[1];
  if (message.who !== 'me') {
    return (
      <MsgIn
        on={isFresh}
        style={{
          flexDirection: 'row',
          gap: space[2],
          alignItems: 'flex-start',
          marginTop,
        }}
      >
        {first ? (
          <ChatAvatar size={36} field={partnerField} imageUrl={partnerImageUrl} />
        ) : (
          <View style={{ width: 36 }} />
        )}
        <View style={{ flex: 1, minWidth: 0, gap: space[1] }}>
          {first && (
            <Text
              style={[text.caption, { color: C.ink, fontWeight: '700', paddingLeft: space[0.5] }]}
            >
              {partner}
            </Text>
          )}
          <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: space[1.5] }}>
            {message.deleted ? (
              <DeletedBubble first={first} swap={false} mine={false} />
            ) : (
              <View
                style={[
                  bubbleR(false, first),
                  {
                    maxWidth: layout.chatIncomingMessageMaxWidth,
                    backgroundColor: C.surface,
                    paddingVertical: space[2.5],
                    paddingHorizontal: space[3.5],
                    ...shadowCompat.card,
                  },
                ]}
              >
                <Text style={[text.label, { color: C.ink, fontWeight: '400' }]}>
                  {message.text}
                </Text>
              </View>
            )}
            {last && (
              <Text
                style={[
                  text.badge,
                  { color: C.textMuted, fontWeight: '400', paddingBottom: space[0.5] },
                ]}
              >
                {formatChatClock(message.at)}
              </Text>
            )}
          </View>
        </View>
      </MsgIn>
    );
  }

  return (
    <MsgIn
      on={isFresh}
      style={{
        flexDirection: 'row',
        justifyContent: 'flex-end',
        alignItems: 'flex-end',
        gap: space[1.5],
        marginTop,
      }}
    >
      <View style={{ alignItems: 'flex-end', gap: space[0.5], paddingBottom: space[0.5] }}>
        {message.sendState === 'failed' ? (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: space[1] }}>
            <AlertCircleIcon size={14} />
            <Text style={[text.badge, { color: C.danger, fontWeight: '600' }]}>전송 실패</Text>
          </View>
        ) : message.sendState === 'sending' ? (
          <Text style={[text.badge, { color: C.textMuted, fontWeight: '400' }]}>전송 중</Text>
        ) : (
          last && (
            <Text style={[text.badge, { color: C.textMuted, fontWeight: '400' }]}>
              {formatChatClock(message.at)}
            </Text>
          )
        )}
      </View>
      {message.deleted ? (
        <DeletedBubble first={first} swap={swapped} mine />
      ) : (
        <MyBubble
          text={message.text ?? ''}
          accent={accent}
          first={first}
          pending={message.sendState === 'sending'}
          onPress={message.sendState === 'failed' ? () => onOpenMenu(message.id) : undefined}
          onLongPress={() => onOpenMenu(message.id)}
        />
      )}
    </MsgIn>
  );
});

const bubbleR = (mine: boolean, first: boolean) =>
  first
    ? mine
      ? {
          borderTopLeftRadius: radius.bubble,
          borderTopRightRadius: radius.sm,
          borderBottomRightRadius: radius.bubble,
          borderBottomLeftRadius: radius.bubble,
        }
      : {
          borderTopLeftRadius: radius.sm,
          borderTopRightRadius: radius.bubble,
          borderBottomRightRadius: radius.bubble,
          borderBottomLeftRadius: radius.bubble,
        }
    : { borderRadius: radius.bubble };

function MsgIn({ on, style, children }: { on: boolean; style: object; children: React.ReactNode }) {
  const v = useEnter(duration.d3, easing.out, 0, on);
  return (
    <Animated.View
      style={[
        style,
        on
          ? {
              opacity: v,
              transform: [
                { translateY: v.interpolate({ inputRange: [0, 1], outputRange: [10, 0] }) },
                { scale: v.interpolate({ inputRange: [0, 1], outputRange: [0.96, 1] }) },
              ],
            }
          : null,
      ]}
    >
      {children}
    </Animated.View>
  );
}

function MutedMark() {
  const v = useEnter(duration.d2);
  return (
    <Animated.View
      accessibilityLabel="알림 꺼짐"
      style={{
        opacity: v,
        transform: [{ scale: v.interpolate({ inputRange: [0, 1], outputRange: [0.94, 1] }) }],
      }}
    >
      <BellOffIcon size={15} />
    </Animated.View>
  );
}

const MESSAGE_MENU_ACCESSIBILITY_ACTIONS = [{ name: 'openMenu', label: '메시지 메뉴 열기' }];

function MyBubble({
  text: message,
  accent,
  first,
  pending,
  onPress,
  onLongPress,
}: {
  text: string;
  accent: string;
  first: boolean;
  pending: boolean;
  onPress?: () => void;
  onLongPress: () => void;
}) {
  const [p] = useState(() => new Animated.Value(0));
  const to = (v: number) =>
    Animated.timing(p, {
      toValue: v,
      duration: duration.d1,
      easing: easing.out,
      useNativeDriver: true,
    }).start();
  return (
    <Pressable
      onPress={onPress}
      onLongPress={onLongPress}
      delayLongPress={450}
      onPressIn={() => to(1)}
      onPressOut={() => to(0)}
      accessible
      accessibilityLabel={message}
      accessibilityHint="추가 메뉴에서 메시지를 복사하거나 삭제할 수 있습니다"
      accessibilityActions={MESSAGE_MENU_ACCESSIBILITY_ACTIONS}
      onAccessibilityAction={(event) => {
        if (event.nativeEvent.actionName === 'openMenu') onLongPress();
      }}
      style={{ maxWidth: layout.chatMessageMaxWidth, opacity: pending ? 0.6 : 1 }}
    >
      <Animated.View
        style={[
          bubbleR(true, first),
          {
            backgroundColor: accent,
            paddingVertical: space[2.5],
            paddingHorizontal: space[3.5],
            overflow: 'hidden',
            transform: [{ scale: p.interpolate({ inputRange: [0, 1], outputRange: [1, 0.96] }) }],
          },
        ]}
      >
        <Text style={[text.label, { color: C.surface, fontWeight: '400' }]}>{message}</Text>
        <Animated.View
          pointerEvents="none"
          style={{
            position: 'absolute',
            left: 0,
            right: 0,
            top: 0,
            bottom: 0,
            backgroundColor: C.ink,
            opacity: p.interpolate({ inputRange: [0, 1], outputRange: [0, 0.08] }),
          }}
        />
      </Animated.View>
    </Pressable>
  );
}

function DayLabel({ label }: { label: string }) {
  return (
    <View style={{ alignItems: 'center', paddingTop: space[4], paddingBottom: space[1.5] }}>
      <View
        style={{
          backgroundColor: C.line,
          borderRadius: radius.full,
          paddingVertical: space[1],
          paddingHorizontal: space[3],
        }}
      >
        <Text style={[text.meta, { color: C.textSecondary, fontWeight: '600' }]}>{label}</Text>
      </View>
    </View>
  );
}

function DeletedBubble({ first, swap, mine }: { first: boolean; swap: boolean; mine: boolean }) {
  const v = useEnter(duration.d3, easing.out, 0, swap);
  return (
    <Animated.View
      style={[
        bubbleR(mine, first),
        {
          flexDirection: 'row',
          alignItems: 'center',
          gap: space[1.5],
          backgroundColor: C.surface,
          borderWidth: 1,
          borderColor: C.line,
          paddingVertical: space[2],
          paddingHorizontal: space[3],
        },
        swap
          ? {
              opacity: v.interpolate({ inputRange: [0, 1], outputRange: [0.2, 1] }),
              transform: [{ scale: v.interpolate({ inputRange: [0, 1], outputRange: [0.96, 1] }) }],
            }
          : null,
      ]}
    >
      <DeletedIcon />
      <Text style={[text.body, { color: C.textMuted, fontWeight: '400' }]}>삭제된 메시지예요</Text>
    </Animated.View>
  );
}

function PartnerGoneNotice({ bottomInset }: { bottomInset: number }) {
  return (
    <View
      style={{ paddingTop: space[2.5], paddingBottom: bottomInset, paddingHorizontal: space[4] }}
    >
      <View
        style={{
          minHeight: layout.minimumTouchTargetSize,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <Text
          accessibilityLiveRegion="polite"
          style={[text.body, { color: C.textSecondary, fontWeight: '400', textAlign: 'center' }]}
        >
          탈퇴했거나 이용할 수 없는 회원에게는{'\n'}메시지를 보낼 수 없어요
        </Text>
      </View>
    </View>
  );
}

function Composer({
  value,
  onChange,
  onSend,
  empty,
  accent,
  placeholder,
  bottomInset,
}: {
  value: string;
  onChange: (s: string) => void;
  onSend: () => void;
  empty: boolean;
  accent: string;
  placeholder: string;
  bottomInset: number;
}) {
  const reduce = useReducedMotion();
  const on = useTween(empty ? 0 : 1, reduce ? 0 : duration.d1, easing.inOut, false);
  const sc = useTween(empty ? 0 : 1, reduce ? 0 : duration.d1, easing.inOut);
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: space[2],
        paddingTop: space[2.5],
        paddingRight: space[3],
        paddingBottom: bottomInset,
        paddingLeft: space[4],
      }}
    >
      <Animated.View
        style={{
          flex: 1,
          minWidth: 0,
          height: layout.minimumTouchTargetSize,
          borderRadius: layout.minimumTouchTargetSize / 2,
          borderWidth: 1.5,
          borderColor: on.interpolate({
            inputRange: [0, 1],
            outputRange: [C.surfaceMuted, accent],
          }),
          backgroundColor: on.interpolate({
            inputRange: [0, 1],
            outputRange: [C.surfaceMuted, C.surface],
          }),
          justifyContent: 'center',
          paddingHorizontal: space[4],
        }}
      >
        <TextInput
          value={value}
          onChangeText={onChange}
          onSubmitEditing={onSend}
          submitBehavior="submit"
          maxLength={CHAT_MESSAGE_MAX_LENGTH}
          returnKeyType="send"
          placeholder={placeholder}
          placeholderTextColor={C.textFaint}
          accessibilityLabel="메시지 입력"
          style={[text.label, { color: C.ink, fontWeight: '400', padding: 0 }]}
        />
      </Animated.View>
      <Pressable
        onPress={onSend}
        disabled={empty}
        accessibilityRole="button"
        accessibilityLabel="보내기"
      >
        <Animated.View
          style={{
            transform: [{ scale: sc.interpolate({ inputRange: [0, 1], outputRange: [0.92, 1] }) }],
          }}
        >
          <Animated.View
            style={{
              width: layout.minimumTouchTargetSize,
              height: layout.minimumTouchTargetSize,
              borderRadius: layout.minimumTouchTargetSize / 2,
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: on.interpolate({
                inputRange: [0, 1],
                outputRange: [C.line, accent],
              }),
            }}
          >
            <SendIcon color={empty ? C.textFaint : C.surface} />
          </Animated.View>
        </Animated.View>
      </Pressable>
    </View>
  );
}
