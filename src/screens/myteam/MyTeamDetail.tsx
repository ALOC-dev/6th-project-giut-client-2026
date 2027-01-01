import { useState, type ReactNode } from 'react';
import { View } from 'react-native';

import { BottomSheet, Button, ErrorView, LoadingView, Text } from '@/components/ui';

import { ApplicantDetail } from './ApplicantDetail';
import { ApplicationPanel, ProgressSteps } from './ApplicationPanel';
import { confirmApplicationDecision } from './confirmApplicationDecision';
import { styles } from './MyTeamScreen.styles';
import { ApplicantCards, MemberStrip, NoApplicants } from './TeamCards';
import type { Applicant, ApplicantDecision, Application, Member, Team } from './types';

const CANCEL_ERROR = '지원을 취소하지 못했어요. 잠시 후 다시 시도해주세요.';
const DECIDE_ERROR = '처리하지 못했어요. 잠시 후 다시 시도해주세요.';

export type MyTeamDetailProps = {
  team: Team;
  status?: 'loading' | 'error' | 'ready';
  onRetry?: () => void;
  application?: Application;
  applicants?: Applicant[];
  members?: Member[];
  inviteSection?: ReactNode;
  onOpenTeam?: () => void;
  onCancelApplication?: () => Promise<void>;
  onDecide?: (applicant: Applicant, decision: ApplicantDecision) => Promise<void>;
  onApplicantsClose?: () => void;
  getErrorMessage?: (error: unknown) => string | null;
  showToast: (message: string) => void;
};

export function MyTeamDetail({
  team,
  status = 'ready',
  onRetry,
  application,
  applicants = [],
  members = [],
  inviteSection,
  onOpenTeam,
  onCancelApplication,
  onDecide,
  onApplicantsClose,
  getErrorMessage,
  showToast,
}: MyTeamDetailProps) {
  const [cancelVisible, setCancelVisible] = useState(false);
  const [canceling, setCanceling] = useState(false);
  const [applicantIndex, setApplicantIndex] = useState(0);
  const [applicantVisible, setApplicantVisible] = useState(false);
  const [decisions, setDecisions] = useState<Record<string, ApplicantDecision>>({});
  const [deciding, setDeciding] = useState(false);

  if (status === 'loading') {
    return <LoadingView variant="section" accessibilityLabel={`${team.name} 정보 불러오는 중`} />;
  }
  if (status === 'error') {
    return (
      <ErrorView
        variant="section"
        title="팀 정보를 불러오지 못했어요"
        onRetry={onRetry}
        retryAccessibilityLabel={`${team.name} 정보 다시 불러오기`}
      />
    );
  }

  const cancelApplication = async () => {
    if (canceling || !onCancelApplication) return;
    setCanceling(true);
    try {
      await onCancelApplication();
      setCancelVisible(false);
      showToast('지원을 취소했어요');
    } catch (error) {
      showToast(getErrorMessage?.(error) ?? CANCEL_ERROR);
    } finally {
      setCanceling(false);
    }
  };

  const decide = async (applicant: Applicant, decision: ApplicantDecision) => {
    if (deciding || !onDecide) return;
    setDeciding(true);
    try {
      await onDecide(applicant, decision);
      setDecisions((current) => ({ ...current, [applicant.id]: decision }));
    } catch (error) {
      showToast(getErrorMessage?.(error) ?? DECIDE_ERROR);
    } finally {
      setDeciding(false);
    }
  };

  const closeApplicants = () => {
    setApplicantVisible(false);
    if (Object.keys(decisions).length > 0) {
      setDecisions({});
      onApplicantsClose?.();
    }
  };

  const memberStrip = members.length ? (
    <MemberStrip members={members} onOpenTeam={onOpenTeam} />
  ) : null;

  return (
    <>
      {team.kind === 'pending' && application ? (
        <>
          <ProgressSteps />
          <ApplicationPanel application={application} onCancel={() => setCancelVisible(true)} />
        </>
      ) : null}

      {team.kind === 'leader' ? (
        <>
          {applicants.length > 0 ? (
            <ApplicantCards
              applicants={applicants}
              onOpen={(index) => {
                setApplicantIndex(index);
                setApplicantVisible(true);
              }}
            />
          ) : (
            <NoApplicants />
          )}
          {inviteSection}
          {memberStrip}
        </>
      ) : null}

      {team.kind === 'member' ? memberStrip : null}

      <ApplicantDetail
        visible={applicantVisible}
        applicants={applicants}
        index={applicantIndex}
        decisions={decisions}
        deciding={deciding}
        onIndexChange={setApplicantIndex}
        onClose={closeApplicants}
        onDecide={(applicant, decision) =>
          confirmApplicationDecision(
            decision,
            { name: applicant.name },
            () => void decide(applicant, decision),
          )
        }
      />

      <BottomSheet
        visible={cancelVisible}
        title="지원을 취소할까요?"
        accessibilityLabel="지원 취소 확인"
        onClose={() => {
          if (!canceling) setCancelVisible(false);
        }}
        footer={
          <View style={styles.sheetActions}>
            <Button
              label="계속 기다리기"
              variant="secondary"
              disabled={canceling}
              onPress={() => setCancelVisible(false)}
              style={styles.sheetButton}
            />
            <Button
              label="지원 취소하기"
              variant="danger"
              loading={canceling}
              onPress={cancelApplication}
              style={styles.sheetButton}
            />
          </View>
        }
      >
        <Text variant="body" color="textSecondary" style={styles.sheetDescription}>
          {team.name} 팀에 보낸 지원서가 사라지고 되돌릴 수 없어요.
        </Text>
      </BottomSheet>
    </>
  );
}
