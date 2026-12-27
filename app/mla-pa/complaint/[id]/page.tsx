/* eslint-disable react-hooks/set-state-in-effect */
"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  Alert,
  Button,
  Card,
  Col,
  Divider,
  Image,
  Modal,
  Row,
  Select,
  Skeleton,
  Space,
  Steps,
} from "antd";
import { FormProvider, Resolver, useForm } from "react-hook-form";
import { valibotResolver } from "@hookform/resolvers/valibot";
import {
  assignAdminComplaintOfficerAction,
  getAdminComplaintDetailAction,
  raiseAdminComplaintQueryAction,
  rejectComplaintAction,
  getAvailableWorksAction,
  convertComplaintToWorkAction,
  type AdminComplaintDetail,
  type AdminOfficerSummary,
} from "@/actions/admin";
import { useLanguage } from "@/components/provider/language_provider";
import { CustomMultiSelect } from "@/components/inputfields/multiselect";
import { CustomTextAreaInput } from "@/components/inputfields/textareainput";
import { onFormError } from "@/utils/method";
import {
  adminQueryValidationSchema,
  type adminQueryValidationForm,
} from "@/schema/adminQueryValidationSchema";
import {
  rejectComplaintValidationSchema,
  type rejectComplaintValidationForm,
} from "@/schema/rejectComplaintValidationSchema";

const STATUS_COLORS: Record<string, string> = {
  PENDING: "#f59e0b",
  IN_PROGRESS: "#2563eb",
  WORK_IN_PROGRESS: "#06b6d4",
  QUERY_RAISED: "#ea580c",
  RESOLVED: "#16a34a",
  CLOSED: "#0f766e",
  REJECTED: "#dc2626",
  ESCALATED: "#7c3aed",
  AUTO_CLOSED: "#6b7280",
};

const RESPONSE_COLORS: Record<string, string> = {
  RESOLVED: "#16a34a",
  QUERY: "#ea580c",
  REJECTED: "#dc2626",
  WORK_IN_PROGESS: "#06b6d4",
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

export default function AdminComplaintDetailPage() {
  const params = useParams<{ id: string }>();
  const { language, t } = useLanguage();

  const [complaint, setComplaint] = useState<AdminComplaintDetail | null>(null);
  const [officers, setOfficers] = useState<AdminOfficerSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [assigning, setAssigning] = useState(false);
  const [querying, setQuerying] = useState(false);
  const [rejecting, setRejecting] = useState(false);
  const [assignedOfficerToken, setAssignedOfficerToken] = useState("");
  const [convertToWorkModalOpen, setConvertToWorkModalOpen] = useState(false);
  const [convertingToWork, setConvertingToWork] = useState(false);
  const [selectedWorkId, setSelectedWorkId] = useState<number | null>(null);
  const [translatedDescription, setTranslatedDescription] = useState<{
    source: string;
    text: string;
  } | null>(null);
  const [availableWorks, setAvailableWorks] = useState<
    Array<{
      id: number;
      title: string;
      description: string;
      departmentId: number;
      status: string;
      departmentName: string;
    }>
  >([]);
  const [loadingWorks, setLoadingWorks] = useState(false);
  const [alert, setAlert] = useState<{
    type: "error" | "success" | "warning" | "info";
    text: string;
  } | null>(null);

  const complaintId = Number(params.id);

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

  // Form setup for officer assignment
  const assignOfficerMethods = useForm<{ officerId: string }>({
    defaultValues: {
      officerId: "",
    },
    mode: "onChange",
  });

  // Form setup for query
  const queryMethods = useForm<adminQueryValidationForm>({
    defaultValues: {
      message: "",
    },
    resolver: valibotResolver(
      adminQueryValidationSchema,
    ) as Resolver<adminQueryValidationForm>,
  });

  // Form setup for rejection
  const rejectMethods = useForm<rejectComplaintValidationForm>({
    defaultValues: {
      message: "",
    },
    resolver: valibotResolver(
      rejectComplaintValidationSchema,
    ) as Resolver<rejectComplaintValidationForm>,
  });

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
          description: "Rejected",
          status: "error" as const,
        };
      }

      if (complaint.status === "ESCALATED" && index === 6) {
        return {
          title,
          description: "Reopened by citizen dispute",
          status: "process" as const,
        };
      }

      if (index < currentStep) {
        return {
          title,
          description: "Completed",
          status: "finish" as const,
        };
      }

      if (index === currentStep) {
        return {
          title,
          description: formatLabel(complaint.status),
          status: "process" as const,
        };
      }

      return {
        title,
        description: "Pending",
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

  async function assignOfficer(values: { officerId: string }) {
    if (!complaint || !values.officerId) {
      return;
    }

    setAssigning(true);
    setAlert(null);

    const result = await assignAdminComplaintOfficerAction({
      complaintId: complaint.id,
      officerId: Number(values.officerId),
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
    assignOfficerMethods.reset();
    setAlert({
      type: "success",
      text: `${t("adminDetail.success.assign")} ${t("adminDetail.assignmentToken")}: ${result.token}`,
    });

    await loadData();
  }

  async function raiseQuery(values: adminQueryValidationForm) {
    if (!complaint) {
      return;
    }

    setQuerying(true);
    setAlert(null);

    const result = await raiseAdminComplaintQueryAction({
      complaintId: complaint.id,
      message: values.message,
    });

    setQuerying(false);

    if (!result.ok) {
      setAlert({
        type: "error",
        text: result.error ?? t("adminDetail.error.query"),
      });
      return;
    }

    queryMethods.reset();
    setAlert({ type: "success", text: t("adminDetail.success.query") });

    await loadData();
  }

  async function rejectComplaint(values: rejectComplaintValidationForm) {
    if (!complaint) {
      return;
    }

    setRejecting(true);
    setAlert(null);

    const result = await rejectComplaintAction({
      complaintId: complaint.id,
      message: values.message,
    });

    setRejecting(false);

    if (!result.ok) {
      setAlert({
        type: "error",
        text: result.error ?? "Failed to reject complaint",
      });
      return;
    }

    rejectMethods.reset();
    setAlert({ type: "success", text: "Complaint rejected successfully" });

    await loadData();
  }

  async function openConvertToWorkModal() {
    setConvertToWorkModalOpen(true);
    setLoadingWorks(true);
    setSelectedWorkId(null);

    const result = await getAvailableWorksAction();

    setLoadingWorks(false);

    if (!result.ok) {
      setAlert({
        type: "error",
        text: result.error ?? "Failed to load available works",
      });
      return;
    }

    setAvailableWorks(result.works);
  }

  async function submitConvertToWork() {
    if (!complaint || !selectedWorkId) {
      setAlert({
        type: "error",
        text: "Please select a work",
      });
      return;
    }

    setConvertingToWork(true);
    setAlert(null);

    const result = await convertComplaintToWorkAction(
      complaint.id,
      selectedWorkId,
    );

    setConvertingToWork(false);

    if (!result.ok) {
      setAlert({
        type: "error",
        text: result.error ?? "Failed to convert complaint to work",
      });
      return;
    }

    setAlert({ type: "success", text: result.message });
    setConvertToWorkModalOpen(false);
    setSelectedWorkId(null);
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
      <div style={{ marginBottom: 16, fontSize: 12, color: "#6b7280" }}>
        {t("adminDetail.breadcrumb")} &rsaquo;{" "}
        <span style={{ color: "#1a3c6e", fontWeight: 700 }}>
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
          style={{ marginBottom: 20 }}
        />
      )}

      <Row gutter={[20, 20]}>
        <Col xs={24} lg={16}>
          <Card
            style={{ borderRadius: 6 }}
            title={
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 12,
                  flexWrap: "wrap",
                }}
              >
                <span style={{ color: "#1a3c6e", fontWeight: 700 }}>
                  {t("adminDetail.complaint")} #{complaint.id} -{" "}
                  {complaint.category}
                </span>
                <span
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    borderRadius: 999,
                    padding: "2px 10px",
                    fontSize: 12,
                    fontWeight: 700,
                    background: "#f3f4f6",
                    color: STATUS_COLORS[complaint.status] ?? "#111827",
                    border: `1px solid ${STATUS_COLORS[complaint.status] ?? "#d1d5db"}`,
                  }}
                >
                  {formatLabel(complaint.status)}
                </span>
              </div>
            }
          >
            <div className="flex gap-4">
              <div className="bg-gray-100 rounded-md p-3 flex-1">
                <h1 className="text-sm font-normal">
                  {t("adminDetail.complainantName")}
                </h1>
                <p className="text-xs font-semibold text-gray-500">
                  {complaint.user.name?.trim() || t("adminDetail.notProvided")}
                </p>
              </div>
              <div className="bg-gray-100 rounded-md p-3 flex-1">
                <h1 className="text-sm font-normal">
                  {t("adminDetail.mobile")}
                </h1>
                <p className="text-xs font-semibold text-gray-500">
                  {complaint.user.mobile}
                </p>
              </div>
            </div>

            <div className="h-4" />

            <div className="bg-gray-100 rounded-md p-3 flex-1">
              <h1 className="text-sm font-normal">
                {t("adminDetail.address")}
              </h1>
              <p className="text-xs font-semibold text-gray-500">
                {complaint.user.address?.trim() || t("adminDetail.notProvided")}
              </p>
            </div>

            <div className="h-4" />

            <div className="bg-gray-100 rounded-md p-3 flex-1">
              <h1 className="text-sm font-normal">
                {t("adminDetail.targetDate")}
              </h1>
              <p className="text-xs font-semibold text-gray-500">
                {complaint.plannedCompletionDate
                  ? new Date(
                      complaint.plannedCompletionDate,
                    ).toLocaleDateString("en-IN")
                  : t("adminDetail.notSet")}
              </p>
            </div>

            <div className="h-4" />

            <div className="flex gap-4">
              <div className="bg-gray-100 rounded-md p-3 flex-1">
                <h1 className="text-sm font-normal">
                  {t("adminDetail.category")}
                </h1>
                <p className="text-xs font-semibold text-gray-500">
                  {complaint.category}
                </p>
              </div>
              <div className="bg-gray-100 rounded-md p-3 flex-1">
                <h1 className="text-sm font-normal">
                  {t("adminDetail.subCategory")}
                </h1>
                <p className="text-xs font-semibold text-gray-500">
                  {complaint.subcategory || t("adminDetail.na")}
                </p>
              </div>
            </div>

            <div className="h-4" />

            <div className="flex gap-4">
              <div className="bg-gray-100 rounded-md p-3 flex-1">
                <h1 className="text-sm font-normal">Locality</h1>
                <p className="text-xs font-semibold text-gray-500">
                  {complaint.locality ?? t("adminDetail.notSpecified")}
                </p>
              </div>
              <div className="bg-gray-100 rounded-md p-3 flex-1">
                <h1 className="text-sm font-normal">Sublocality</h1>
                <p className="text-xs font-semibold text-gray-500">
                  {complaint.sublocality ?? t("adminDetail.notSpecified")}
                </p>
              </div>
              <div className="bg-gray-100 rounded-md p-3 flex-1">
                <h1 className="text-sm font-normal">
                  {t("adminDetail.latitude")} & {t("adminDetail.longitude")}
                </h1>
                <p className="text-xs font-semibold text-gray-500">
                  {complaint.lat}, {complaint.lng}
                </p>
                <a
                  href={`https://www.google.com/maps?layer=c&cbll=${complaint.lat},${complaint.lng}`}
                  target="_blank"
                  rel="noreferrer"
                  style={{ display: "inline-block", marginTop: 8 }}
                >
                  <Button
                    size="small"
                    style={{
                      borderColor: "#1a3c6e",
                      color: "#1a3c6e",
                      fontSize: 11,
                    }}
                  >
                    {t("adminDetail.openInGoogleMaps")}
                  </Button>
                </a>
              </div>
            </div>

            <div className="h-4" />

            <div className="bg-gray-100 rounded-md p-3 flex-1">
              <h1 className="text-sm font-normal">Affected Citizens Count</h1>
              <p className="text-xs font-semibold text-gray-500">
                {complaint.cluster
                  ? complaint.cluster.totalAffectedCitizensCount
                  : complaint.affectedCitizensCount}
              </p>
            </div>

            <div className="h-4" />

            <div className="bg-gray-100 rounded-md p-3 flex-1">
              <h1 className="text-sm font-normal">
                {t("adminDetail.description")}
              </h1>
              <p
                className="text-xs font-semibold text-gray-500"
                style={{ whiteSpace: "pre-wrap" }}
              >
                {displayDescription}
              </p>
            </div>

            <div className="h-4" />

            <div className="bg-gray-100 rounded-md p-3 flex-1">
              <h1 className="text-sm font-normal">Complaint Address</h1>
              <p className="text-xs font-semibold text-gray-500">
                {complaint.address?.trim() || t("adminDetail.notProvided")}
              </p>
            </div>

            {complaint.cluster && (
              <>
                <Divider
                  plain
                  style={{ fontSize: 13, color: "#888", margin: "16px 0 12px" }}
                >
                  Complaint Cluster
                </Divider>
                <Card
                  size="small"
                  style={{ borderRadius: 6, borderLeft: "3px solid #1a3c6e" }}
                >
                  <div style={{ fontSize: 12, color: "#6b7280" }}>
                    Department
                  </div>
                  <div style={{ fontWeight: 700, color: "#1a3c6e" }}>
                    {complaint.cluster.departmentName}
                  </div>
                  <div style={{ marginTop: 6, fontSize: 12, color: "#6b7280" }}>
                    Cluster Complaint Count: {complaint.cluster.complaintCount}
                  </div>
                  <div style={{ marginTop: 2, fontSize: 12, color: "#6b7280" }}>
                    Cluster Total Affected Citizens:{" "}
                    {complaint.cluster.totalAffectedCitizensCount}
                  </div>

                  <Divider style={{ margin: "12px 0" }} />
                  <Space
                    orientation="vertical"
                    size="small"
                    style={{ width: "100%" }}
                  >
                    {complaint.cluster.complaints.map((item) => (
                      <Card
                        key={item.id}
                        size="small"
                        style={{
                          borderRadius: 6,
                          borderLeft: item.isCurrentComplaint
                            ? "3px solid #16a34a"
                            : "3px solid #1a3c6e",
                        }}
                        styles={{
                          body: {
                            padding: 10,
                          },
                        }}
                      >
                        <div
                          style={{
                            display: "flex",
                            justifyContent: "space-between",
                            alignItems: "center",
                            gap: 8,
                            flexWrap: "wrap",
                          }}
                        >
                          <div>
                            <div
                              style={{
                                color: "#1a3c6e",
                                fontWeight: 700,
                                fontSize: 12,
                              }}
                            >
                              Complaint #{item.id}
                              {item.isCurrentComplaint && (
                                <span
                                  style={{
                                    marginLeft: 8,
                                    display: "inline-flex",
                                    alignItems: "center",
                                    borderRadius: 999,
                                    padding: "2px 8px",
                                    fontSize: 10,
                                    fontWeight: 700,
                                    background: "#dcfce7",
                                    color: "#166534",
                                    border: "1px solid #bbf7d0",
                                  }}
                                >
                                  Main Complaint
                                </span>
                              )}
                            </div>
                            <div
                              style={{
                                fontSize: 11,
                                color: "#6b7280",
                                marginTop: 2,
                              }}
                            >
                              {item.category}
                              {item.subcategory ? ` / ${item.subcategory}` : ""}
                            </div>
                            <div
                              style={{
                                fontSize: 11,
                                color: "#6b7280",
                                marginTop: 2,
                              }}
                            >
                              Status: {formatLabel(item.status)}
                              {item.locality
                                ? ` | Locality: ${item.locality}`
                                : ""}
                              {item.sublocality
                                ? ` | Sublocality: ${item.sublocality}`
                                : ""}
                            </div>
                            <div
                              style={{
                                fontSize: 11,
                                color: "#6b7280",
                                marginTop: 2,
                              }}
                            >
                              Affected Citizens (Cluster Total):{" "}
                              {complaint.cluster?.totalAffectedCitizensCount ??
                                complaint.affectedCitizensCount}
                            </div>
                          </div>

                          <Link href={`/mla-pa/complaint/${item.id}`}>
                            <Button
                              size="small"
                              style={{
                                borderColor: "#1a3c6e",
                                color: "#1a3c6e",
                              }}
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
                  style={{ fontSize: 13, color: "#888", margin: "16px 0 12px" }}
                >
                  Officer Assignment History
                </Divider>
                <Space
                  orientation="vertical"
                  size="small"
                  style={{ width: "100%" }}
                >
                  {complaint.officerAssignmentHistory.map((entry) => (
                    <Card
                      key={entry.id}
                      size="small"
                      style={{
                        borderRadius: 6,
                        borderLeft: "3px solid #1a3c6e",
                      }}
                      styles={{
                        body: {
                          padding: 10,
                        },
                      }}
                    >
                      <div
                        style={{
                          display: "flex",
                          justifyContent: "space-between",
                          alignItems: "center",
                          gap: 8,
                          flexWrap: "wrap",
                        }}
                      >
                        <div
                          style={{
                            color: "#1a3c6e",
                            fontWeight: 700,
                            fontSize: 12,
                          }}
                        >
                          {entry.officer.name}
                        </div>
                        {entry.isCurrent && (
                          <span
                            style={{
                              display: "inline-flex",
                              alignItems: "center",
                              borderRadius: 999,
                              padding: "2px 10px",
                              fontSize: 10,
                              fontWeight: 700,
                              background: "#dcfce7",
                              color: "#166534",
                              border: "1px solid #bbf7d0",
                            }}
                          >
                            Current
                          </span>
                        )}
                      </div>
                      <div
                        style={{ fontSize: 11, color: "#6b7280", marginTop: 2 }}
                      >
                        {entry.officer.designation} -{" "}
                        {entry.officer.department.name}
                      </div>
                      <div
                        style={{ fontSize: 11, color: "#6b7280", marginTop: 2 }}
                      >
                        Assigned on:{" "}
                        {new Date(entry.createdAt).toLocaleString("en-IN")}
                      </div>
                      <div
                        style={{ fontSize: 11, color: "#6b7280", marginTop: 2 }}
                      >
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
                  style={{ fontSize: 13, color: "#888", margin: "16px 0 12px" }}
                >
                  {t("adminDetail.officerResponse")}
                </Divider>
                <Space
                  orientation="vertical"
                  size="middle"
                  style={{ width: "100%" }}
                >
                  {officerResponses.map((response) => (
                    <Card
                      key={response.id}
                      size="small"
                      style={{
                        borderRadius: 6,
                        borderLeft: "3px solid #1a3c6e",
                      }}
                    >
                      <div
                        style={{
                          display: "flex",
                          justifyContent: "space-between",
                          gap: 12,
                          flexWrap: "wrap",
                          marginBottom: 8,
                        }}
                      >
                        <div>
                          <div style={{ color: "#1a3c6e", fontWeight: 700 }}>
                            {response.officer.name}
                          </div>
                          <div
                            style={{
                              display: "block",
                              fontSize: 12,
                              color: "#6b7280",
                            }}
                          >
                            {response.officer.department.name}
                          </div>
                        </div>
                        <div style={{ textAlign: "right" }}>
                          <span
                            style={{
                              display: "inline-flex",
                              alignItems: "center",
                              borderRadius: 999,
                              padding: "2px 10px",
                              fontSize: 12,
                              fontWeight: 700,
                              background: "#f3f4f6",
                              color:
                                RESPONSE_COLORS[response.type] ?? "#111827",
                              border: `1px solid ${RESPONSE_COLORS[response.type] ?? "#d1d5db"}`,
                            }}
                          >
                            {formatLabel(response.type)}
                          </span>
                          <div
                            style={{
                              display: "block",
                              fontSize: 12,
                              color: "#6b7280",
                            }}
                          >
                            {new Date(response.createdAt).toLocaleString()}
                          </div>
                        </div>
                      </div>
                      <div
                        style={{
                          display: "block",
                          lineHeight: 1.7,
                          whiteSpace: "pre-wrap",
                        }}
                      >
                        {response.message}
                      </div>
                      {response.proofUrl && (
                        <div style={{ marginTop: 12 }}>
                          <a
                            href={response.proofUrl}
                            target="_blank"
                            rel="noreferrer"
                          >
                            <Button
                              size="small"
                              style={{
                                borderColor: "#1a3c6e",
                                color: "#1a3c6e",
                              }}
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

            {complaint.media.length > 0 && (
              <>
                <Divider
                  plain
                  style={{ fontSize: 13, color: "#888", margin: "16px 0 12px" }}
                >
                  {t("adminDetail.evidence")}
                </Divider>
                <Image.PreviewGroup>
                  <Row gutter={[12, 12]}>
                    {complaint.media.map((item) => (
                      <Col key={item.id} xs={24} sm={12} md={8}>
                        <Card
                          size="small"
                          style={{
                            borderRadius: 6,
                            borderLeft: "3px solid #1a3c6e",
                          }}
                          styles={{
                            body: {
                              padding: 10,
                            },
                          }}
                        >
                          {item.type === "IMAGE" ? (
                            <Image
                              src={item.fileUrl}
                              alt={
                                item.fileUrl.split("/").pop() ||
                                "Complaint image"
                              }
                              width="100%"
                              style={{
                                borderRadius: 4,
                                objectFit: "cover",
                                aspectRatio: "4 / 3",
                              }}
                            />
                          ) : (
                            <a
                              href={item.fileUrl}
                              target="_blank"
                              rel="noreferrer"
                            >
                              <Button
                                block
                                style={{
                                  borderColor: "#1a3c6e",
                                  color: "#1a3c6e",
                                }}
                              >
                                {t("adminDetail.viewProof")}
                              </Button>
                            </a>
                          )}
                          <div
                            style={{
                              marginTop: 8,
                              fontSize: 11,
                              color: "#6b7280",
                            }}
                          >
                            {item.fileUrl.split("/").pop()}
                          </div>
                        </Card>
                      </Col>
                    ))}
                  </Row>
                </Image.PreviewGroup>
              </>
            )}
          </Card>
        </Col>

        <Col xs={24} lg={8}>
          <Space orientation="vertical" style={{ width: "100%" }} size="middle">
            <Card
              title={
                <span style={{ color: "#1a3c6e", fontWeight: 700 }}>
                  {t("adminDetail.assignOfficer")}
                </span>
              }
              style={{ borderRadius: 6, borderTop: "3px solid #1a3c6e" }}
              size="small"
            >
              <FormProvider {...assignOfficerMethods}>
                <form
                  onSubmit={assignOfficerMethods.handleSubmit((values) =>
                    assignOfficer(values),
                  )}
                >
                  {currentAssignment && (
                    <div
                      style={{
                        marginBottom: 12,
                        padding: 10,
                        background: "#f7f9fc",
                        borderLeft: "3px solid #1a3c6e",
                        borderRadius: 4,
                      }}
                    >
                      <div style={{ fontSize: 12, color: "#6b7280" }}>
                        {t("adminDetail.currentAssignedOfficer")}
                      </div>
                      <div
                        style={{
                          color: "#1a3c6e",
                          fontWeight: 700,
                          marginTop: 2,
                        }}
                      >
                        {currentAssignment.officer.name}
                      </div>
                      <div
                        style={{ fontSize: 12, color: "#6b7280", marginTop: 2 }}
                      >
                        {currentAssignment.officer.designation} -{" "}
                        {currentAssignment.officer.department.name}
                      </div>
                      <div
                        style={{ fontSize: 12, color: "#6b7280", marginTop: 2 }}
                      >
                        {t("adminDetail.status")}:{" "}
                        {formatLabel(currentAssignment.status)}
                      </div>
                    </div>
                  )}
                  <CustomMultiSelect<{ officerId: string }>
                    name="officerId"
                    title={
                      currentAssignment
                        ? t("adminDetail.changeOfficer")
                        : t("adminDetail.selectOfficer")
                    }
                    placeholder={
                      currentAssignment
                        ? t("adminDetail.selectOfficerReassignPlaceholder")
                        : t("adminDetail.selectOfficerPlaceholder")
                    }
                    required={true}
                    options={relevantOfficers.map((officer) => ({
                      value: String(officer.id),
                      label: `${officer.name} (${officer.designation}) - ${officer.department.name}`,
                    }))}
                  />
                  {relevantOfficers.length === 0 && (
                    <Alert
                      type="warning"
                      title={t("adminDetail.noRelevantOfficersWarning")}
                      showIcon
                      style={{ marginBottom: 12, marginTop: 12 }}
                    />
                  )}
                  <Button
                    type="primary"
                    block
                    htmlType="submit"
                    disabled={relevantOfficers.length === 0 || assigning}
                    loading={assigning}
                    style={{
                      background: "#1a3c6e",
                      borderColor: "#1a3c6e",
                      fontWeight: 700,
                      color: "#fff",
                      marginTop: 12,
                    }}
                  >
                    {t("adminDetail.assignOfficer")}
                  </Button>
                  {assignedOfficerToken && (
                    <div style={{ marginTop: 12 }}>
                      <div style={{ fontSize: 12, color: "#6b7280" }}>
                        {t("adminDetail.assignmentToken")}:{" "}
                        {assignedOfficerToken}
                      </div>
                      <Button
                        block
                        onClick={sendOfficerLinkOnWhatsApp}
                        style={{
                          marginTop: 8,
                          background: "#25d366",
                          borderColor: "#25d366",
                          color: "#fff",
                          fontWeight: 700,
                        }}
                      >
                        {t("adminDetail.sendDetailsOnWhatsApp")}
                      </Button>
                    </div>
                  )}
                </form>
              </FormProvider>
            </Card>

            <Card
              title={
                <span style={{ color: "#e07b00", fontWeight: 700 }}>
                  {t("adminDetail.raiseQuery")}
                </span>
              }
              style={{ borderRadius: 6, borderTop: "3px solid #e07b00" }}
              size="small"
            >
              <FormProvider {...queryMethods}>
                <form
                  onSubmit={queryMethods.handleSubmit(
                    (values) => raiseQuery(values),
                    onFormError,
                  )}
                >
                  <CustomTextAreaInput<adminQueryValidationForm>
                    name="message"
                    title={t("adminDetail.queryMessage")}
                    placeholder={t("adminDetail.queryPlaceholder")}
                    required={true}
                    maxlength={500}
                  />
                  <Button
                    block
                    htmlType="submit"
                    loading={querying}
                    disabled={querying}
                    style={{
                      background: "#e07b00",
                      borderColor: "#e07b00",
                      color: "#fff",
                      fontWeight: 700,
                      marginTop: 12,
                    }}
                  >
                    {t("adminDetail.sendQuery")}
                  </Button>
                </form>
              </FormProvider>
            </Card>

            <Card
              title={
                <span style={{ color: "#dc2626", fontWeight: 700 }}>
                  Reject Complaint
                </span>
              }
              style={{ borderRadius: 6, borderTop: "3px solid #dc2626" }}
              size="small"
            >
              <FormProvider {...rejectMethods}>
                <form
                  onSubmit={rejectMethods.handleSubmit(
                    (values) => rejectComplaint(values),
                    onFormError,
                  )}
                >
                  <CustomTextAreaInput<rejectComplaintValidationForm>
                    name="message"
                    title="Rejection Reason"
                    placeholder="Explain why the complaint is being rejected..."
                    required={true}
                    maxlength={500}
                  />
                  <Button
                    block
                    htmlType="submit"
                    loading={rejecting}
                    disabled={rejecting || complaint?.status === "REJECTED"}
                    style={{
                      background: "#dc2626",
                      borderColor: "#dc2626",
                      color: "#fff",
                      fontWeight: 700,
                      marginTop: 12,
                    }}
                  >
                    Reject Complaint
                  </Button>
                </form>
              </FormProvider>
            </Card>

            <Card
              title={
                <span style={{ color: "#7c3aed", fontWeight: 700 }}>
                  Convert to Works
                </span>
              }
              style={{ borderRadius: 6, borderTop: "3px solid #7c3aed" }}
              size="small"
            >
              <div style={{ fontSize: 12, color: "#6b7280", marginBottom: 12 }}>
                Convert this complaint to a work and map it with an existing or
                new work.
              </div>
              <Button
                block
                onClick={openConvertToWorkModal}
                style={{
                  background: "#7c3aed",
                  borderColor: "#7c3aed",
                  color: "#fff",
                  fontWeight: 700,
                }}
              >
                Convert to Works
              </Button>
            </Card>

            <Modal
              title="Select Work to Convert Complaint"
              open={convertToWorkModalOpen}
              onCancel={() => {
                setConvertToWorkModalOpen(false);
                setSelectedWorkId(null);
              }}
              onOk={submitConvertToWork}
              confirmLoading={convertingToWork}
              okText="Convert"
              okButtonProps={{
                disabled: !selectedWorkId,
                loading: convertingToWork,
              }}
              width={700}
            >
              {loadingWorks ? (
                <Skeleton active paragraph={{ rows: 4 }} />
              ) : availableWorks.length === 0 ? (
                <Alert
                  type="info"
                  message="No available works found"
                  description="Please create a work first before converting this complaint."
                  showIcon
                />
              ) : (
                <Select
                  placeholder="Select a work to convert this complaint to..."
                  value={selectedWorkId}
                  onChange={setSelectedWorkId}
                  style={{ width: "100%", marginBottom: 16 }}
                  options={availableWorks.map((work) => ({
                    label: (
                      <div>
                        <div style={{ fontWeight: 700, color: "#1a3c6e" }}>
                          {work.title}
                        </div>
                        <div style={{ fontSize: 12, color: "#6b7280" }}>
                          {work.departmentName} - {work.status}
                        </div>
                      </div>
                    ),
                    value: work.id,
                  }))}
                />
              )}
            </Modal>

            {workflowState && (
              <Card
                title={
                  <span style={{ color: "#1a3c6e", fontWeight: 700 }}>
                    {t("adminDetail.workflowTitle")}
                  </span>
                }
                style={{ borderRadius: 6, borderTop: "3px solid #1a3c6e" }}
                size="small"
              >
                <div
                  style={{
                    marginBottom: 12,
                    padding: 10,
                    background: "#f7f9fc",
                    borderLeft: "3px solid #1a3c6e",
                    borderRadius: 4,
                  }}
                >
                  <div style={{ fontSize: 12, color: "#6b7280" }}>
                    {t("adminDetail.workflowCurrentStep")}
                  </div>
                  <div
                    style={{ color: "#1a3c6e", fontWeight: 700, marginTop: 2 }}
                  >
                    {workflowState.currentStepLabel}
                  </div>
                  <div
                    style={{
                      fontSize: 12,
                      color: "#6b7280",
                      marginTop: 4,
                      lineHeight: 1.6,
                    }}
                  >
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
    </div>
  );
}
