"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  CalendarPlus,
  CheckCircle2,
  Clock,
  Send,
  UserCheck,
  UserX,
  XCircle,
} from "lucide-react";
import { useTranslations } from "next-intl";
import {
  recordInterviewAttendanceAction,
  recordRecruiterDecisionAction,
  scheduleInterviewAction,
  sendToManagerAction,
} from "@/app/(app)/candidates/[id]/actions";
import {
  Button,
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
  Input,
  Textarea,
  toast,
} from "@/components/ui";
import type { CandidateStage } from "@/lib/theme/theme";
import type { Enums } from "@/types/database.types";
import type { CandidateInterviewItem } from "./candidate-detail-types";
import {
  cairoDateTimeLocalToIso,
  canRecordAttendance,
  canRecordRecruiterDecision,
  canScheduleInterview,
  canSendToManager,
  getDefaultCairoDateTimeLocal,
  INTERVIEW_NOTE_MAX_LENGTH,
  MANAGER_NAME_MAX_LENGTH,
} from "./interview-schemas";

export interface InterviewPanelProps {
  candidateId: string;
  candidateDisplayName?: string;
  stage: CandidateStage;
  decisionTrack: Enums<"decision_track">;
  latestInterview: CandidateInterviewItem | null;
  canMutate: boolean;
  isAdminUser: boolean;
}

/**
 * Interview scheduling, attendance marking, recruiter-track accept/reject, and
 * manager-track send-to-manager controls mounted inside CandidateDetail.
 */
export function InterviewPanel({
  candidateId,
  candidateDisplayName,
  stage,
  decisionTrack,
  latestInterview,
  canMutate,
  isAdminUser,
}: InterviewPanelProps) {
  const t = useTranslations("candidates");
  const router = useRouter();

  const [scheduleOpen, setScheduleOpen] = React.useState(false);
  const [decisionNote, setDecisionNote] = React.useState("");
  const [managerNote, setManagerNote] = React.useState("");
  const [pendingAction, setPendingAction] = React.useState<string | null>(null);

  const showScheduleBtn = canMutate && canScheduleInterview(stage);
  const showAttendance =
    canMutate && latestInterview !== null && canRecordAttendance(stage, decisionTrack, isAdminUser);
  const showRecruiterDecision =
    canMutate && canRecordRecruiterDecision(stage, decisionTrack, isAdminUser);
  const showSendToManager = canMutate && canSendToManager(stage, decisionTrack);
  const showAwaitingManager = decisionTrack === "manager" && stage === "sent_to_manager";

  function handleAttendance(attended: boolean) {
    if (!latestInterview || pendingAction) {
      return;
    }

    setPendingAction(attended ? "attended" : "no_show");
    void recordInterviewAttendanceAction({
      candidateId,
      interviewId: latestInterview.id,
      attended,
    })
      .then((res) => {
        if (res.status === "ok") {
          toast.success(t("interviews.attendanceSuccess"));
          router.refresh();
          return;
        }
        toast.error(res.message);
      })
      .catch(() => {
        toast.error(t("interviews.attendanceError"));
      })
      .finally(() => {
        setPendingAction(null);
      });
  }

  function handleRecruiterDecision(decision: "accepted" | "rejected") {
    if (pendingAction) {
      return;
    }

    setPendingAction(decision);
    void recordRecruiterDecisionAction({
      candidateId,
      decision,
      note: decisionNote,
    })
      .then((res) => {
        if (res.status === "ok") {
          toast.success(t("interviews.decisionSuccess"));
          setDecisionNote("");
          router.refresh();
          return;
        }
        toast.error(res.message);
      })
      .catch(() => {
        toast.error(t("interviews.decisionError"));
      })
      .finally(() => {
        setPendingAction(null);
      });
  }

  function handleSendToManager() {
    if (pendingAction) {
      return;
    }

    setPendingAction("send_to_manager");
    void sendToManagerAction({
      candidateId,
      note: managerNote,
    })
      .then((res) => {
        if (res.status === "ok") {
          toast.success(t("interviews.sendToManagerSuccess"));
          setManagerNote("");
          router.refresh();
          return;
        }
        toast.error(res.message);
      })
      .catch(() => {
        toast.error(t("interviews.sendToManagerError"));
      })
      .finally(() => {
        setPendingAction(null);
      });
  }

  if (
    !showScheduleBtn &&
    !showAttendance &&
    !showRecruiterDecision &&
    !showSendToManager &&
    !showAwaitingManager
  ) {
    return null;
  }

  return (
    <div className="flex min-w-0 flex-col gap-3" data-slot="interview-panel">
      {showAwaitingManager && (
        <div
          role="status"
          className="border-border-strong bg-info-bg text-info flex items-start gap-2 rounded-md border px-3 py-2.5 text-sm font-medium"
        >
          <Clock className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <p className="min-w-0 leading-relaxed">{t("interviews.awaitingManagerBanner")}</p>
        </div>
      )}

      {showScheduleBtn && (
        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            variant="secondary"
            disabled={pendingAction !== null}
            onClick={() => setScheduleOpen(true)}
            className="min-h-11"
          >
            <CalendarPlus className="text-brand-600 h-4 w-4" aria-hidden="true" />
            <span>{t("interviews.scheduleButton")}</span>
          </Button>
        </div>
      )}

      {showAttendance && (
        <div className="border-border bg-surface-subtle flex flex-col gap-2 rounded-md border p-3">
          <p className="text-text text-xs font-semibold">{t("interviews.attendanceTitle")}</p>
          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              variant="primary"
              size="sm"
              loading={pendingAction === "attended"}
              disabled={pendingAction !== null}
              onClick={() => handleAttendance(true)}
              className="min-h-11"
            >
              <UserCheck className="h-4 w-4" aria-hidden="true" />
              <span>{t("interviews.markAttended")}</span>
            </Button>
            <Button
              type="button"
              variant="danger"
              size="sm"
              loading={pendingAction === "no_show"}
              disabled={pendingAction !== null}
              onClick={() => handleAttendance(false)}
              className="min-h-11"
            >
              <UserX className="h-4 w-4" aria-hidden="true" />
              <span>{t("interviews.markNoShow")}</span>
            </Button>
          </div>
        </div>
      )}

      {showRecruiterDecision && (
        <div className="border-border bg-surface-subtle flex flex-col gap-3 rounded-md border p-3">
          <p className="text-text text-xs font-semibold">
            {t("interviews.recruiterDecisionTitle")}
          </p>
          <Input
            label={t("interviews.decisionNoteLabel")}
            placeholder={t("interviews.decisionNotePlaceholder")}
            value={decisionNote}
            onChange={(event) => setDecisionNote(event.target.value)}
            disabled={pendingAction !== null}
          />
          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              variant="primary"
              loading={pendingAction === "accepted"}
              disabled={pendingAction !== null}
              onClick={() => handleRecruiterDecision("accepted")}
              className="min-h-11"
            >
              <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
              <span>{t("interviews.acceptButton")}</span>
            </Button>
            <Button
              type="button"
              variant="danger"
              loading={pendingAction === "rejected"}
              disabled={pendingAction !== null}
              onClick={() => handleRecruiterDecision("rejected")}
              className="min-h-11"
            >
              <XCircle className="h-4 w-4" aria-hidden="true" />
              <span>{t("interviews.rejectButton")}</span>
            </Button>
          </div>
        </div>
      )}

      {showSendToManager && (
        <div className="border-border bg-surface-subtle flex flex-col gap-3 rounded-md border p-3">
          <Input
            label={t("interviews.decisionNoteLabel")}
            placeholder={t("interviews.sendToManagerNotePlaceholder")}
            value={managerNote}
            onChange={(event) => setManagerNote(event.target.value)}
            disabled={pendingAction !== null}
          />
          <Button
            type="button"
            variant="primary"
            loading={pendingAction === "send_to_manager"}
            disabled={pendingAction !== null}
            onClick={handleSendToManager}
            className="min-h-11 w-fit"
          >
            <Send className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
            <span>{t("interviews.sendToManagerButton")}</span>
          </Button>
        </div>
      )}

      <Drawer open={scheduleOpen} onOpenChange={setScheduleOpen}>
        <DrawerContent>
          <DrawerHeader>
            <DrawerTitle>{t("interviews.drawerTitle")}</DrawerTitle>
            <DrawerDescription>
              {candidateDisplayName
                ? `${candidateDisplayName} — ${t("interviews.drawerDescription")}`
                : t("interviews.drawerDescription")}
            </DrawerDescription>
          </DrawerHeader>
          {scheduleOpen && (
            <ScheduleInterviewForm
              key={candidateId}
              candidateId={candidateId}
              decisionTrack={decisionTrack}
              onClose={() => setScheduleOpen(false)}
              onSuccess={() => router.refresh()}
            />
          )}
        </DrawerContent>
      </Drawer>
    </div>
  );
}

interface ScheduleInterviewFormProps {
  candidateId: string;
  decisionTrack: Enums<"decision_track">;
  onClose: () => void;
  onSuccess: () => void;
}

function ScheduleInterviewForm({
  candidateId,
  decisionTrack,
  onClose,
  onSuccess,
}: ScheduleInterviewFormProps) {
  const t = useTranslations("candidates");
  const tUi = useTranslations("ui");

  const [scheduledLocal, setScheduledLocal] = React.useState(() => getDefaultCairoDateTimeLocal());
  const [managerName, setManagerName] = React.useState("");
  const [note, setNote] = React.useState("");
  const [dateError, setDateError] = React.useState<string | undefined>();
  const [bannerError, setBannerError] = React.useState<string | undefined>();
  const [isSubmitting, setIsSubmitting] = React.useState(false);

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSubmitting) {
      return;
    }

    setBannerError(undefined);
    const scheduledIso = cairoDateTimeLocalToIso(scheduledLocal);
    if (!scheduledIso) {
      setDateError(t("interviews.scheduledAtInvalid"));
      return;
    }

    if (
      managerName.trim().length > MANAGER_NAME_MAX_LENGTH ||
      note.trim().length > INTERVIEW_NOTE_MAX_LENGTH
    ) {
      setBannerError(t("interviews.scheduleError"));
      return;
    }

    setDateError(undefined);
    setIsSubmitting(true);

    void scheduleInterviewAction({
      candidateId,
      scheduledAt: scheduledIso,
      managerName: decisionTrack === "manager" ? managerName : undefined,
      note,
    })
      .then((res) => {
        if (res.status === "ok") {
          toast.success(t("interviews.scheduleSuccess"));
          onClose();
          onSuccess();
          return;
        }
        setBannerError(res.message);
      })
      .catch(() => {
        setBannerError(t("interviews.scheduleError"));
      })
      .finally(() => {
        setIsSubmitting(false);
      });
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="flex min-w-0 flex-col gap-4">
      {bannerError && (
        <div
          role="alert"
          className="border-danger/30 bg-danger-bg text-danger flex items-start gap-2 rounded-md border px-3 py-2.5 text-sm font-medium"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <p className="min-w-0 leading-relaxed">{bannerError}</p>
        </div>
      )}

      <Input
        type="datetime-local"
        label={t("interviews.scheduledAtLabel")}
        value={scheduledLocal}
        onChange={(event) => {
          setScheduledLocal(event.target.value);
          if (dateError) {
            setDateError(undefined);
          }
        }}
        required
        disabled={isSubmitting}
        error={dateError}
        dir="ltr"
        className="text-start tabular-nums"
      />

      {decisionTrack === "manager" && (
        <Input
          label={t("interviews.managerNameLabel")}
          placeholder={t("interviews.managerNamePlaceholder")}
          value={managerName}
          onChange={(event) => setManagerName(event.target.value)}
          disabled={isSubmitting}
        />
      )}

      <Textarea
        label={t("interviews.noteLabel")}
        placeholder={t("interviews.notePlaceholder")}
        value={note}
        onChange={(event) => setNote(event.target.value)}
        disabled={isSubmitting}
      />

      <DrawerFooter>
        <Button
          type="button"
          variant="secondary"
          disabled={isSubmitting}
          onClick={onClose}
          className="min-h-11 w-full sm:w-auto"
        >
          {tUi("cancel")}
        </Button>
        <Button
          type="submit"
          variant="primary"
          loading={isSubmitting}
          disabled={isSubmitting}
          className="min-h-11 w-full sm:w-auto"
        >
          <span>
            {isSubmitting ? t("interviews.submittingSchedule") : t("interviews.submitSchedule")}
          </span>
        </Button>
      </DrawerFooter>
    </form>
  );
}
