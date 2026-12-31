import { router } from 'expo-router';

import { MAX_BUG_REPORT_LENGTH, sendBugReport } from '@/api/bugReportApi';
import { InquiryScreen } from '@/screens/inquiry';

export default function InquiryRoute() {
  return (
    <InquiryScreen
      maxLength={MAX_BUG_REPORT_LENGTH}
      onSubmit={sendBugReport}
      onDone={() => router.back()}
    />
  );
}
