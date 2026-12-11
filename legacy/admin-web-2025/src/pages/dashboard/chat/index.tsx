import { AuthGuard } from "../../../components/auth/AuthGuard";
import { ChatPanel } from "../../../components/chat/ChatPanel";
import DashboardLayout from "../../../components/common/DashboardLayout";

export function ChatDashboardIndex() {
  return (
    <>
      <AuthGuard />

      <DashboardLayout headerName="Chat">
        <ChatPanel />
      </DashboardLayout>
    </>
  );
}
