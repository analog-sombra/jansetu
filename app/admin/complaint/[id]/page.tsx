/* eslint-disable react-hooks/set-state-in-effect */
"use client";

import { type ReactNode, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  Alert,
  Button,
  Card,
  Col,
  Divider,
  Form,
  Image,
  Input,
  Modal,
  Row,
  Select,
  Skeleton,
  Space,
  Steps,
  Upload,
  message,
} from "antd";
import type { UploadFile } from "antd";
import type { RcFile } from "antd/es/upload/interface";
import { UploadOutlined, EyeOutlined } from "@ant-design/icons";
import {
  assignAdminComplaintOfficerAction,
  createAdminComplaintMediaAction,
  getAdminComplaintDetailAction,
  raiseAdminComplaintQueryAction,
  updateAdminComplaintPriorityAction,
  type AdminComplaintDetail,
  type AdminOfficerSummary,
} from "@/actions/admin";
import { useLanguage } from "@/components/provider/language_provider";

const STATUS_CLASSES: Record<string, string> = {
  PENDING: "border-amber-500 text-amber-500",
  IN_PROGRESS: "border-blue-600 text-blue-600",
  WORK_IN_PROGRESS: "border-cyan-500 text-cyan-500",
  QUERY_RAISED: "border-orange-600 text-orange-600",
  RESOLVED: "border-green-600 text-green-600",
  CLOSED: "border-teal-700 text-teal-700",
  REJECTED: "border-red-600 text-red-600",
  ESCALATED: "border-violet-600 text-violet-600",
  AUTO_CLOSED: "border-gray-500 text-gray-500",
};

const RESPONSE_CLASSES: Record<string, string> = {
  RESOLVED: "border-green-600 text-green-600",
  QUERY: "border-orange-600 text-orange-600",
  REJECTED: "border-red-600 text-red-600",
  WORK_IN_PROGESS: "border-cyan-500 text-cyan-500",
};

function formatLabel(value: string) {
  return value.replaceAll("_", " ");
}

function makeWhatsAppLink(phone: string, message: string) {
  const normalizedPhone = phone.replace(/\D/g, "").replace(/^0+/, "");
  const internationalPhone = normalizedPhone.startsWith("91")
    ? normalizedPhone
    : `91${normalizedPhone}`;

  return `https://wa.me/${internationalPhone}?text=${encodeURIComponent(message)}`;
}

function DetailItem({
  label,
  children,
}: {
  label: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="flex-1 rounded-md bg-gray-100 p-3">
      <h2 className="text-sm font-normal">{label}</h2>
      <div className="text-xs font-semibold text-gray-500">{children}</div>
    </div>
  );
}

export default function AdminComplaintDetailPage() {
  const params = useParams<{ id: string }>();
  const { language, t } = useLanguage();

  const [complaint, setComplaint] = useState<AdminComplaintDetail | null>(null);
  const [officers, setOfficers] = useState<AdminOfficerSummary[]>([]);
  const [officerId, setOfficerId] = useState<string>("");
  const [queryMessage, setQueryMessage] = useState("");
  const [loading, setLoading] = useState(true);
  const [assigning, setAssigning] = useState(false);
  const [querying, setQuerying] = useState(false);
  const [updatingPriority, setUpdatingPriority] = useState(false);
  const [uploadingMedia, setUploadingMedia] = useState(false);
  const [showUploadMedia, setShowUploadMedia] = useState(false);
  const [mediaFiles, setMediaFiles] = useState<UploadFile[]>([]);
  const [mediaType, setMediaType] = useState<"BEFORE" | "PROGRESS" | "AFTER" | "DOCUMENT">("PROGRESS");
  const [mediaCaption, setMediaCaption] = useState("");
  const [assignedOfficerToken, setAssignedOfficerToken] = useState("");
  const [translatedDescription, setTranslatedDescription] = useState<{
    source: string;
    text: string;
  } | null>(null);
  const [alert, setAlert] = useState<{
    type: "error" | "success" | "warning" | "info";
    text: string;
  } | null>(null);

  const complaintId = Number(params.id);
  const MAX_MEDIA_FILES = 10;

  useEffect(() => {
    const controller = new AbortController();
    const baseDescription = complaint?.description ?? "";

    async function translateDescription() {
      if (!baseDescription.trim()) return;

      try {
        const response = await fetch("/api/translate", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            text: baseDescription,
            targetLanguage: language,
          }),
          signal: controller.signal,
        });

        if (!response.ok) return;

        const result = (await response.json()) as {
          translatedText?: string;
        };

        if (!controller.signal.aborted) {
          setTranslatedDescription({
            source: baseDescription,
            text: result.translatedText ?? baseDescription,
          });
        }
      } catch (error) {
        if (error instanceof Error && error.name !== "AbortError") {
          console.error("Failed to translate complaint description:", error);
        }
      }
    }

    void translateDescription();

    return () => controller.abort();
  }, [complaint?.description, language]);

  const displayDescription =
    translatedDescription &&
    translatedDescription.source === complaint?.description
      ? translatedDescription.text
      : (complaint?.description ?? "");

  async function loadData() {
    if (!Number.isInteger(complaintId) || complaintId <= 0) {
      setComplaint(null);
      setOfficers([]);
      setAlert({ type: "error", text: t("adminDetail.error.load") });
      setLoading(false);
      return;
    }

    setLoading(true);
    setAlert(null);

    const result = await getAdminComplaintDetailAction(complaintId);

    if (!result.ok) {
      setComplaint(null);
      setOfficers([]);
      setAssignedOfficerToken("");
      setAlert({
        type: "error",
        text: result.error ?? t("adminDetail.error.load"),
      });
      setLoading(false);
      return;
    }

    const tokens = result.complaint.assignments;

    if (tokens.length > 0) {
      setAssignedOfficerToken(tokens[0].token);
    } else {
      setAssignedOfficerToken("");
    }

    setComplaint(result.complaint);
    setOfficers(result.officers);
    setLoading(false);
  }

  useEffect(() => {
    void loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params.id, t]);

  const officerResponses = useMemo(() => {
    if (!complaint) {
      return [];
    }

    return complaint.assignments
      .flatMap((assignment) =>
        assignment.responses.map((response) => ({
          ...response,
          officer: assignment.officer,
        })),
      )
      .sort(
        (left, right) =>
          new Date(right.createdAt).getTime() -
          new Date(left.createdAt).getTime(),
      );
  }, [complaint]);

  const currentAssignment = useMemo(() => {
    if (!complaint || complaint.assignments.length === 0) {
      return null;
    }

    return complaint.assignments[0];
  }, [complaint]);

  const relevantOfficers = useMemo(() => {
    if (!complaint) {
      return [];
    }

    // Use the category's department from the database
    if (!complaint.categoryDepartment) {
      return [];
    }

    return officers.filter(
      (officer) => officer.department.id === complaint.categoryDepartment?.id,
    );
  }, [complaint, officers]);

  const workflowState = useMemo(() => {
    if (!complaint) {
      return null;
    }

    const statusToStep: Record<string, number> = {
      PENDING: 0,
      IN_PROGRESS: 1,
      WORK_IN_PROGRESS: 2,
      QUERY_RAISED: 3,
      RESOLVED: 4,
      CLOSED: 5,
      AUTO_CLOSED: 5,
      REJECTED: 5,
      ESCALATED: 6,
    };

    const stepTitles = [
      "Filed",
      "Assigned",
      "Work In Progress",
      "Query Raised",
      "Resolved",
      "Closed",
      "Escalated / Reopened",
    ];

    const currentStep = statusToStep[complaint.status] ?? 0;
    const currentStepLabel = stepTitles[currentStep] ?? "Filed";

    let helperText = `${t("adminDetail.status")}: ${formatLabel(complaint.status)}.`;
    if (complaint.status === "PENDING") {
      helperText = "Complaint is filed and waiting for officer assignment.";
    } else if (complaint.status === "IN_PROGRESS") {
      helperText = "Officer has been assigned to this complaint.";
    } else if (complaint.status === "WORK_IN_PROGRESS") {
      helperText = "Officer is working on the complaint and needs more time.";
    } else if (complaint.status === "QUERY_RAISED") {
      helperText = "Officer raised a query and is awaiting clarification.";
    } else if (complaint.status === "RESOLVED") {
      helperText =
        "Officer resolved the complaint. Citizen completion is pending.";
    } else if (complaint.status === "CLOSED") {
      helperText = "Citizen marked this complaint as completed.";
    } else if (complaint.status === "AUTO_CLOSED") {
      helperText = "Admin auto-closed this complaint.";
    } else if (complaint.status === "REJECTED") {
      helperText = "Officer rejected this complaint.";
    } else if (complaint.status === "ESCALATED") {
      helperText =
        "Citizen disputed/reopened this complaint and it is escalated.";
    }

    const items = stepTitles.map((title, index) => {
      if (complaint.status === "REJECTED" && index === 5) {
        return {
          title,
          content: "Rejected",
          status: "error" as const,
        };
      }

      if (complaint.status === "ESCALATED" && index === 6) {
        return {
          title,
          content: "Reopened by citizen dispute",
          status: "process" as const,
        };
      }

      if (index < currentStep) {
        return {
          title,
          content: "Completed",
          status: "finish" as const,
        };
      }

      if (index === currentStep) {
        return {
          title,
          content: formatLabel(complaint.status),
          status: "process" as const,
        };
      }

      return {
        title,
        content: "Pending",
        status: "wait" as const,
      };
    });

    return {
      currentStep,
      currentStepLabel,
      helperText,
      items,
    };
  }, [complaint, t]);

  async function assignOfficer() {
    if (!complaint || !officerId) {
      return;
    }

    setAssigning(true);
    setAlert(null);

    const result = await assignAdminComplaintOfficerAction({
      complaintId: complaint.id,
      officerId: Number(officerId),
    });

    setAssigning(false);

    if (!result.ok) {
      setAssignedOfficerToken("");
      setAlert({
        type: "error",
        text: result.error ?? t("adminDetail.error.assign"),
      });
      return;
    }

    setAssignedOfficerToken(result.token);
    setOfficerId("");
    setAlert({
      type: "success",
      text: `${t("adminDetail.success.assign")} ${t("adminDetail.assignmentToken")}: ${result.token}`,
    });

    await loadData();
  }

  async function uploadComplaintMedia() {
    if (!complaint) {
      return;
    }

    const files: RcFile[] = mediaFiles.flatMap((item) =>
      item.originFileObj ? [item.originFileObj as RcFile] : [],
    );

    if (files.length === 0) {
      setAlert({ type: "warning", text: "Please select at least one image." });
      return;
    }

    const formData = new FormData();
    formData.append("complaintId", String(complaint.id));
    formData.append("mediaType", mediaType);
    if (mediaCaption.trim()) {
      formData.append("caption", mediaCaption.trim());
    }
    for (const file of files) {
      formData.append("files", file);
    }

    setUploadingMedia(true);
    setAlert(null);

    const result = await createAdminComplaintMediaAction(formData);

    setUploadingMedia(false);

    if (!result.ok) {
      setAlert({ type: "error", text: result.error });
      return;
    }

    message.success(`Uploaded ${result.createdCount} image(s) successfully.`);
    setMediaFiles([]);
    setMediaCaption("");
    setShowUploadMedia(false);
    await loadData();
  }

  function sendOfficerLinkOnWhatsApp() {
    const assignedOfficer = complaint?.assignments.find(
      (assignment) => assignment.token === assignedOfficerToken,
    )?.officer;

    if (!assignedOfficerToken || !complaint || !assignedOfficer?.phone) {
      return;
    }

    const message = [
      t("adminDetail.whatsapp.title"),
      "",
      `Officer: ${assignedOfficer.name}`,
      `${t("adminDetail.whatsapp.complaintId")}: ${complaint.id}`,
      `${t("adminDetail.whatsapp.status")}: ${formatLabel(complaint.status)}`,
      `${t("adminDetail.whatsapp.category")}: ${complaint.category}`,
      `${t("adminDetail.whatsapp.subcategory")}: ${complaint.subcategory || t("adminDetail.na")}`,
      `${t("adminDetail.whatsapp.complainantName")}: ${complaint.user.name?.trim() || t("adminDetail.notProvided")}`,
      `${t("adminDetail.whatsapp.complainantMobile")}: ${complaint.user.mobile}`,
      `${t("adminDetail.whatsapp.address")}: ${complaint.user.address?.trim() || t("adminDetail.notProvided")}`,
      `Locality: ${complaint.locality ?? t("adminDetail.notSpecified")}`,
      `Sublocality: ${complaint.sublocality ?? t("adminDetail.notSpecified")}`,
      `${t("adminDetail.whatsapp.targetDate")}: ${complaint.plannedCompletionDate ? new Date(complaint.plannedCompletionDate).toLocaleDateString("en-IN") : t("adminDetail.notSet")}`,
      "",
      `${t("adminDetail.whatsapp.link")}: ${window.location.origin}/officer/${assignedOfficerToken}`,
    ].join("\n");
    // `${t("adminDetail.assignmentToken")}: ${assignedOfficerToken}`,

    window.open(
      makeWhatsAppLink(assignedOfficer.phone, message),
      "_blank",
      "noopener,noreferrer",
    );
  }

  async function raiseQuery() {
    if (!complaint || !queryMessage.trim()) {
      return;
    }

    setQuerying(true);
    setAlert(null);

    const result = await raiseAdminComplaintQueryAction({
      complaintId: complaint.id,
      message: queryMessage,
    });

    setQuerying(false);

    if (!result.ok) {
      setAlert({
        type: "error",
        text: result.error ?? t("adminDetail.error.query"),
      });
      return;
    }

    setQueryMessage("");
    setAlert({ type: "success", text: t("adminDetail.success.query") });

    await loadData();
  }

  async function addPriorityBy40() {
    if (!complaint) {
      return;
    }

    setUpdatingPriority(true);
    setAlert(null);

    const result = await updateAdminComplaintPriorityAction(complaint.id);

    setUpdatingPriority(false);

    if (!result.ok) {
      setAlert({
        type: "error",
        text: result.error ?? "Unable to update complaint priority.",
      });
      return;
    }

    setAlert({
      type: "success",
      text: `Priority updated to ${result.priority} for complaint #${result.complaintId}.`,
    });

    await loadData();
  }

  if (loading) {
    return (
      <div>
        <Skeleton active paragraph={{ rows: 6 }} />
      </div>
    );
  }

  if (!complaint) {
    return (
      <Alert
        type="error"
        title={alert?.text ?? t("adminDetail.error.load")}
        showIcon
      />
    );
  }

  return (
    <div>
      <div className="mb-4 text-xs text-gray-500">
        {t("adminDetail.breadcrumb")} &rsaquo;{" "}
        <span className="font-bold text-[#1a3c6e]">
          #{complaint.id} - {complaint.category}
        </span>
      </div>

      {alert && (
        <Alert
          type={alert.type}
          title={alert.text}
          showIcon
          closable
          onClose={() => setAlert(null)}
          className="mb-5"
        />
      )}

      <Row gutter={[20, 20]}>
        <Col xs={24} lg={16}>
          <Card
            className="rounded-md"
            title={
              <div className="flex flex-wrap items-center gap-3">
                <span className="font-bold text-[#1a3c6e]">
                  {t("adminDetail.complaint")} #{complaint.id} -{" "}
                  {complaint.category}
                </span>
                <span
                  className={`inline-flex items-center rounded-full border bg-gray-100 px-2.5 py-0.5 text-xs font-bold ${
                    STATUS_CLASSES[complaint.status] ??
                    "border-gray-300 text-gray-900"
                  }`}
                >
                  {formatLabel(complaint.status)}
                </span>
              </div>
            }
          >
            <div className="flex gap-4">
              <DetailItem label={t("adminDetail.complainantName")}>
                {complaint.user.name?.trim() || t("adminDetail.notProvided")}
              </DetailItem>
              <DetailItem label={t("adminDetail.mobile")}>
                {complaint.user.mobile}
              </DetailItem>
            </div>

            <div className="h-4" />

            <DetailItem label={t("adminDetail.address")}>
              {complaint.user.address?.trim() || t("adminDetail.notProvided")}
            </DetailItem>

            <div className="h-4" />

            <DetailItem label={t("adminDetail.targetDate")}>
              {complaint.plannedCompletionDate
                ? new Date(
                    complaint.plannedCompletionDate,
                  ).toLocaleDateString("en-IN")
                : t("adminDetail.notSet")}
            </DetailItem>

            <div className="h-4" />

            <div className="flex gap-4">
              <DetailItem label={t("adminDetail.category")}>
                {complaint.category}
              </DetailItem>
              <DetailItem label={t("adminDetail.subCategory")}>
                {complaint.subcategory || t("adminDetail.na")}
              </DetailItem>
            </div>

            <div className="h-4" />

            <div className="flex gap-4">
              <DetailItem label="Locality">
                {complaint.locality ?? t("adminDetail.notSpecified")}
              </DetailItem>
              <DetailItem label="Sublocality">
                {complaint.sublocality ?? t("adminDetail.notSpecified")}
              </DetailItem>
              <DetailItem
                label={
                  <>
                    {t("adminDetail.latitude")} & {t("adminDetail.longitude")}
                  </>
                }
              >
                {complaint.lat}, {complaint.lng}
                <a
                  href={`https://www.google.com/maps?layer=c&cbll=${complaint.lat},${complaint.lng}`}
                  target="_blank"
                  rel="noreferrer"
                  className="mt-2 inline-block"
                >
                  <Button
                    size="small"
                    className="border-[#1a3c6e]! text-[11px]! text-[#1a3c6e]!"
                  >
                    {t("adminDetail.openInGoogleMaps")}
                  </Button>
                </a>
              </DetailItem>
            </div>

            <div className="h-4" />

            <DetailItem label="Affected Citizens Count">
              {complaint.cluster
                ? complaint.cluster.totalAffectedCitizensCount
                : complaint.affectedCitizensCount}
            </DetailItem>

            <div className="h-4" />

            <DetailItem label="Priority">{complaint.priority}</DetailItem>

            <div className="h-4" />

            <DetailItem label={t("adminDetail.description")}>
              <p className="whitespace-pre-wrap">
                {displayDescription}
              </p>
            </DetailItem>

            <div className="h-4" />

            <DetailItem label="Complaint Address">
              {complaint.address?.trim() || t("adminDetail.notProvided")}
            </DetailItem>

            {complaint.cluster && (
              <>
                <Divider
                  plain
                  className="my-4! mb-3! text-[13px]! text-gray-500!"
                >
                  Complaint Cluster
                </Divider>
                <Card
                  size="small"
                  className="rounded-md border-l-[3px] border-l-[#1a3c6e]"
                >
                  <div className="text-xs text-gray-500">Department</div>
                  <div className="font-bold text-[#1a3c6e]">
                    {complaint.cluster.departmentName}
                  </div>
                  <div className="mt-1.5 text-xs text-gray-500">
                    Cluster Complaint Count: {complaint.cluster.complaintCount}
                  </div>
                  <div className="mt-0.5 text-xs text-gray-500">
                    Cluster Total Affected Citizens:{" "}
                    {complaint.cluster.totalAffectedCitizensCount}
                  </div>

                  <Divider className="my-3!" />
                  <Space orientation="vertical" size="small" className="w-full">
                    {complaint.cluster.complaints.map((item) => (
                      <Card
                        key={item.id}
                        size="small"
                        className={`rounded-md border-l-[3px] ${
                          item.isCurrentComplaint
                            ? "border-l-green-600"
                            : "border-l-[#1a3c6e]"
                        }`}
                        classNames={{ body: "p-2.5!" }}
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div>
                            <div className="text-xs font-bold text-[#1a3c6e]">
                              Complaint #{item.id}
                              {item.isCurrentComplaint && (
                                <span
                                  className="ml-2 inline-flex items-center rounded-full border border-green-200 bg-green-100 px-2 py-0.5 text-[10px] font-bold text-green-800"
                                >
                                  Main Complaint
                                </span>
                              )}
                            </div>
                            <div className="mt-0.5 text-[11px] text-gray-500">
                              {item.category}
                              {item.subcategory ? ` / ${item.subcategory}` : ""}
                            </div>
                            <div className="mt-0.5 text-[11px] text-gray-500">
                              Status: {formatLabel(item.status)}
                              {item.locality ? ` | Locality: ${item.locality}` : ""}
                              {item.sublocality ? ` | Sublocality: ${item.sublocality}` : ""}
                            </div>
                            <div className="mt-0.5 text-[11px] text-gray-500">
                              Affected Citizens (Cluster Total):{" "}
                              {complaint.cluster?.totalAffectedCitizensCount ??
                                complaint.affectedCitizensCount}
                            </div>
                          </div>

                          <Link href={`/admin/complaint/${item.id}`}>
                            <Button
                              size="small"
                              className="border-[#1a3c6e]! text-[#1a3c6e]!"
                            >
                              View
                            </Button>
                          </Link>
                        </div>
                      </Card>
                    ))}
                  </Space>
                </Card>
              </>
            )}

            {complaint.officerAssignmentHistory.length > 0 && (
              <>
                <Divider
                  plain
                  className="my-4! mb-3! text-[13px]! text-gray-500!"
                >
                  Officer Assignment History
                </Divider>
                <Space orientation="vertical" size="small" className="w-full">
                  {complaint.officerAssignmentHistory.map((entry) => (
                    <Card
                      key={entry.id}
                      size="small"
                      className="rounded-md border-l-[3px] border-l-[#1a3c6e]"
                      classNames={{ body: "p-2.5!" }}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="text-xs font-bold text-[#1a3c6e]">
                          {entry.officer.name}
                        </div>
                        {entry.isCurrent && (
                          <span
                            className="inline-flex items-center rounded-full border border-green-200 bg-green-100 px-2.5 py-0.5 text-[10px] font-bold text-green-800"
                          >
                            Current
                          </span>
                        )}
                      </div>
                      <div className="mt-0.5 text-[11px] text-gray-500">
                        {entry.officer.designation} -{" "}
                        {entry.officer.department.name}
                      </div>
                      <div className="mt-0.5 text-[11px] text-gray-500">
                        Assigned on:{" "}
                        {new Date(entry.createdAt).toLocaleString("en-IN")}
                      </div>
                      <div className="mt-0.5 text-[11px] text-gray-500">
                        Assigned by: {entry.assignedByName?.trim() || "Admin"}
                      </div>
                    </Card>
                  ))}
                </Space>
              </>
            )}

            {officerResponses.length > 0 && (
              <>
                <Divider
                  plain
                  className="my-4! mb-3! text-[13px]! text-gray-500!"
                >
                  {t("adminDetail.officerResponse")}
                </Divider>
                <Space orientation="vertical" size="middle" className="w-full">
                  {officerResponses.map((response) => (
                    <Card
                      key={response.id}
                      size="small"
                      className="rounded-md border-l-[3px] border-l-[#1a3c6e]"
                    >
                      <div className="mb-2 flex flex-wrap justify-between gap-3">
                        <div>
                          <div className="font-bold text-[#1a3c6e]">
                            {response.officer.name}
                          </div>
                          <div className="block text-xs text-gray-500">
                            {response.officer.department.name}
                          </div>
                        </div>
                        <div className="text-right">
                          <span
                            className={`inline-flex items-center rounded-full border bg-gray-100 px-2.5 py-0.5 text-xs font-bold ${
                              RESPONSE_CLASSES[response.type] ??
                              "border-gray-300 text-gray-900"
                            }`}
                          >
                            {formatLabel(response.type)}
                          </span>
                          <div className="block text-xs text-gray-500">
                            {new Date(response.createdAt).toLocaleString()}
                          </div>
                        </div>
                      </div>
                      <div className="block whitespace-pre-wrap leading-[1.7]">
                        {response.message}
                      </div>
                      {response.proofUrl && (
                        <div className="mt-3">
                          <a
                            href={response.proofUrl}
                            target="_blank"
                            rel="noreferrer"
                          >
                            <Button
                              size="small"
                              className="border-[#1a3c6e]! text-[#1a3c6e]!"
                            >
                              {t("adminDetail.viewProof")}
                            </Button>
                          </a>
                        </div>
                      )}
                    </Card>
                  ))}
                </Space>
              </>
            )}

            <Divider
              plain
              className="my-4! mb-3! text-[13px]! text-gray-500!"
            >
              {t("adminDetail.evidence")}
            </Divider>

            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div className="text-xs text-gray-500">
                {complaint.media.length} item(s)
              </div>
              <Button
                icon={<UploadOutlined />}
                className="border-[#1a3c6e]! text-[#1a3c6e]!"
                onClick={() => setShowUploadMedia(true)}
              >
                Upload Media
              </Button>
            </div>

            {complaint.media.length === 0 ? (
              <Card size="small" className="border-dashed">
                No media uploaded yet.
              </Card>
            ) : (
              <Image.PreviewGroup>
                <Row gutter={[12, 12]}>
                  {complaint.media.map((item) => (
                    <Col key={item.id} xs={24} sm={12} md={8}>
                      <Card
                        size="small"
                        className="rounded-md border-l-[3px] border-l-[#1a3c6e]"
                        classNames={{ body: "p-2.5!" }}
                      >
                        <Image
                          src={item.fileUrl}
                          alt={item.caption || item.fileUrl.split("/").pop() || "Complaint media"}
                          width="100%"
                          className="aspect-[4/3] max-h-[140px] rounded object-cover"
                          preview={{
                            cover: (
                              <Space>
                                <EyeOutlined />
                                View
                              </Space>
                            ),
                          }}
                        />

                        <div className="mt-2 text-[11px] font-semibold text-[#1a3c6e]">
                          {item.type}
                        </div>

                        {item.caption && (
                          <div className="mt-1 text-[11px] font-medium italic text-gray-700">
                            {item.caption}
                          </div>
                        )}

                        <div className="mt-1 text-[10px] text-gray-500">
                          by {item.uploadedByUser.name || "Admin"}
                        </div>

                        <div className="mt-1 text-[10px] text-gray-500">
                          {new Date(item.createdAt).toLocaleString("en-IN")}
                        </div>
                      </Card>
                    </Col>
                  ))}
                </Row>
              </Image.PreviewGroup>
            )}
          </Card>
        </Col>

        <Col xs={24} lg={8}>
          <Space orientation="vertical" className="w-full" size="middle">
            <Card
              title={
                <span className="font-bold text-violet-600">
                  Complaint Priority
                </span>
              }
              className="rounded-md border-t-[3px] border-t-violet-600"
              size="small"
            >
              <Button
                type="primary"
                block
                loading={updatingPriority}
                onClick={addPriorityBy40}
                className="border-violet-600! bg-violet-600! font-bold! text-white!"
              >
                Mark as Prior
              </Button>
              <div className="mt-2 text-xs text-gray-500">
                Current priority: {complaint.priority}
              </div>
            </Card>

            <Card
              title={
                <span className="font-bold text-[#1a3c6e]">
                  {t("adminDetail.assignOfficer")}
                </span>
              }
              className="rounded-md border-t-[3px] border-t-[#1a3c6e]"
              size="small"
            >
              <Form layout="vertical" requiredMark={false}>
                {currentAssignment && (
                  <div className="mb-3 rounded bg-[#f7f9fc] p-2.5 border-l-[3px] border-l-[#1a3c6e]">
                    <div className="text-xs text-gray-500">
                      {t("adminDetail.currentAssignedOfficer")}
                    </div>
                    <div className="mt-0.5 font-bold text-[#1a3c6e]">
                      {currentAssignment.officer.name}
                    </div>
                    <div className="mt-0.5 text-xs text-gray-500">
                      {currentAssignment.officer.designation} -{" "}
                      {currentAssignment.officer.department.name}
                    </div>
                    <div className="mt-0.5 text-xs text-gray-500">
                      {t("adminDetail.status")}:{" "}
                      {formatLabel(currentAssignment.status)}
                    </div>
                  </div>
                )}

                <Form.Item
                  label={
                    currentAssignment
                      ? t("adminDetail.changeOfficer")
                      : t("adminDetail.selectOfficer")
                  }
                  className="mb-3!"
                >
                  <Select
                    placeholder={
                      currentAssignment
                        ? t("adminDetail.selectOfficerReassignPlaceholder")
                        : t("adminDetail.selectOfficerPlaceholder")
                    }
                    value={officerId || undefined}
                    onChange={(val) => setOfficerId(val)}
                    size="large"
                    className="w-full"
                    options={relevantOfficers.map((officer) => ({
                      value: String(officer.id),
                      label: `${officer.name} (${officer.designation}) - ${officer.department.name}`,
                    }))}
                    notFoundContent={
                      <div className="text-xs text-gray-500">
                        {t("adminDetail.noOfficers")}
                      </div>
                    }
                  />
                </Form.Item>

                {relevantOfficers.length === 0 && (
                  <Alert
                    type="warning"
                    title={t("adminDetail.noRelevantOfficersWarning")}
                    showIcon
                    className="mb-3"
                  />
                )}

                <Button
                  type="primary"
                  block
                  disabled={!officerId}
                  loading={assigning}
                  onClick={assignOfficer}
                  className="border-[#1a3c6e]! bg-[#1a3c6e]! font-bold! text-white!"
                >
                  {t("adminDetail.assignOfficer")}
                </Button>

                {assignedOfficerToken && (
                  <div className="mt-3">
                    <div className="text-xs text-gray-500">
                      {t("adminDetail.assignmentToken")}: {assignedOfficerToken}
                    </div>
                    <Button
                      block
                      onClick={sendOfficerLinkOnWhatsApp}
                      className="mt-2! border-[#25d366]! bg-[#25d366]! font-bold! text-white!"
                    >
                      {t("adminDetail.sendDetailsOnWhatsApp")}
                    </Button>
                  </div>
                )}
              </Form>
            </Card>

            <Card
              title={
                <span className="font-bold text-[#e07b00]">
                  {t("adminDetail.raiseQuery")}
                </span>
              }
              className="rounded-md border-t-[3px] border-t-[#e07b00]"
              size="small"
            >
              <Form layout="vertical" requiredMark={false}>
                <Form.Item
                  label={t("adminDetail.queryMessage")}
                  className="mb-3!"
                >
                  <Input.TextArea
                    rows={3}
                    value={queryMessage}
                    onChange={(e) => setQueryMessage(e.target.value)}
                    placeholder={t("adminDetail.queryPlaceholder")}
                    maxLength={500}
                  />
                </Form.Item>
                <Button
                  block
                  loading={querying}
                  disabled={!queryMessage.trim()}
                  onClick={raiseQuery}
                  className="border-[#e07b00]! bg-[#e07b00]! font-bold! text-white!"
                >
                  {t("adminDetail.sendQuery")}
                </Button>
              </Form>
            </Card>
            {workflowState && (
              <Card
                title={
                  <span className="font-bold text-[#1a3c6e]">
                    {t("adminDetail.workflowTitle")}
                  </span>
                }
                className="rounded-md border-t-[3px] border-t-[#1a3c6e]"
                size="small"
              >
                <div className="mb-3 rounded border-l-[3px] border-l-[#1a3c6e] bg-[#f7f9fc] p-2.5">
                  <div className="text-xs text-gray-500">
                    {t("adminDetail.workflowCurrentStep")}
                  </div>
                  <div className="mt-0.5 font-bold text-[#1a3c6e]">
                    {workflowState.currentStepLabel}
                  </div>
                  <div className="mt-1 text-xs leading-[1.6] text-gray-500">
                    {workflowState.helperText}
                  </div>
                </div>

                <Steps
                  orientation="vertical"
                  current={workflowState.currentStep}
                  size="small"
                  items={workflowState.items}
                />
              </Card>
            )}
          </Space>
        </Col>
      </Row>

      <Modal
        title="Upload Complaint Media"
        open={showUploadMedia}
        onOk={() => void uploadComplaintMedia()}
        okText="Upload"
        confirmLoading={uploadingMedia}
        onCancel={() => {
          setShowUploadMedia(false);
          setMediaFiles([]);
          setMediaType("PROGRESS");
          setMediaCaption("");
        }}
      >
        <Space orientation="vertical" className="w-full" size="middle">
          <Form.Item label="Media Type" className="mb-3!">
            <Select
              value={mediaType}
              onChange={(val) => setMediaType(val as "BEFORE" | "PROGRESS" | "AFTER" | "DOCUMENT")}
              options={[
                { label: "Before", value: "BEFORE" },
                { label: "Progress", value: "PROGRESS" },
                { label: "After", value: "AFTER" },
                { label: "Document", value: "DOCUMENT" },
              ]}
            />
          </Form.Item>

          <Form.Item label="Caption (Optional)" className="mb-3!">
            <Input
              placeholder="Enter media caption"
              value={mediaCaption}
              onChange={(e) => setMediaCaption(e.target.value)}
              maxLength={255}
            />
          </Form.Item>

          <Upload
            multiple
            accept="image/*"
            fileList={mediaFiles}
            beforeUpload={() => false}
            onChange={({ fileList }) => {
              const limitedFiles = fileList.slice(0, MAX_MEDIA_FILES);
              if (fileList.length > MAX_MEDIA_FILES) {
                setAlert({
                  type: "warning",
                  text: `You can upload up to ${MAX_MEDIA_FILES} images at a time.`,
                });
              }
              setMediaFiles(limitedFiles);
            }}
            onRemove={(file) => {
              setMediaFiles((prev) => prev.filter((item) => item.uid !== file.uid));
            }}
            listType="picture-card"
          >
            {mediaFiles.length >= MAX_MEDIA_FILES ? null : "+ Add"}
          </Upload>
        </Space>
      </Modal>
    </div>
  );
}
