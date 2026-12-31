/* eslint-disable react-hooks/incompatible-library */
"use client";

import Link from "next/link";
import {
  type ReactNode,
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";

import { useParams } from "next/navigation";

import {
  createColumnHelper,
  flexRender,
  getCoreRowModel,
  useReactTable,
} from "@tanstack/react-table";

import {
  Alert,
  Button,
  Card,
  Col,
  Divider,
  Image,
  Row,
  Skeleton,
  Space,
  Upload,
} from "antd";
import { EyeOutlined, InboxOutlined } from "@ant-design/icons";
import type { UploadFile } from "antd";
import { FormProvider, Resolver, useForm } from "react-hook-form";
import { valibotResolver } from "@hookform/resolvers/valibot";
import { useLanguage } from "@/components/provider/language_provider";
import { CustomTextAreaInput } from "@/components/inputfields/textareainput";
import { CustomMultiSelect } from "@/components/inputfields/multiselect";
import { CustomDateSelect } from "@/components/inputfields/dateselect";

import {
  assignOfficerByTokenAction,
  getOfficerAssignmentByTokenAction,
  type OfficerCompletedAssignmentSummary,
  submitOfficerResponseAction,
  uploadOfficerProofAction,
  type OfficerAssignmentDetail,
  type SubmitOfficerResponseInput,
} from "@/actions/officer";

import {
  officerResponseValidationSchema,
  type officerResponseValidationForm,
} from "@/schema/officerResponseValidationSchema";

import { onFormError } from "@/utils/method";

const STATUS_BADGE_CLASSES: Record<string, string> = {
  PENDING: "border-amber-500 text-amber-500",
  IN_PROGRESS: "border-blue-600 text-blue-600",
  WORK_IN_PROGRESS: "border-cyan-500 text-cyan-500",
  QUERY_RAISED: "border-orange-600 text-orange-600",
  RESOLVED: "border-green-600 text-green-600",
  REJECTED: "border-red-600 text-red-600",
  ESCALATED: "border-violet-600 text-violet-600",
  AUTO_CLOSED: "border-gray-500 text-gray-500",
};

const RESPONSE_TEXT_CLASSES: Record<string, string> = {
  RESOLVED: "text-green-600",
  QUERY: "text-orange-600",
  REJECTED: "text-red-600",
  WORK_IN_PROGESS: "text-cyan-600",
};

const completedAssignmentColumnHelper =
  createColumnHelper<OfficerCompletedAssignmentSummary>();

type FormValues = officerResponseValidationForm;

function formatLabel(value: string) {
  return value.replaceAll("_", " ");
}

function isComplaintClosed(status: string) {
  return ["RESOLVED", "REJECTED", "AUTO_CLOSED", "COMPLETED"].includes(status);
}

function DetailItem({
  label,
  value,
  multiline = false,
}: {
  label: ReactNode;
  value: ReactNode;
  multiline?: boolean;
}) {
  return (
    <div className="flex-1 rounded-md bg-gray-100 p-3">
      <h2 className="text-sm font-normal">{label}</h2>
      <p
        className={`text-xs font-semibold text-gray-500 ${multiline ? "whitespace-pre-wrap" : ""}`}
      >
        {value}
      </p>
    </div>
  );
}

export default function OfficerTokenPage() {
  const params = useParams<{ token: string }>();
  const token = params.token ?? "";
  const { language, t } = useLanguage();

  const methods = useForm<FormValues>({
    defaultValues: {
      type: "RESOLVED",
      message: "",
      plannedCompletionDate: "",
    },
    resolver: valibotResolver(
      officerResponseValidationSchema,
    ) as Resolver<FormValues>,
  });

  const { handleSubmit, reset: resetForm, watch } = methods;

  const [assignment, setAssignment] = useState<OfficerAssignmentDetail | null>(
    null,
  );
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [assigning, setAssigning] = useState(false);
  const [officerId, setOfficerId] = useState<string>("");
  const [assignedOfficerToken, setAssignedOfficerToken] = useState("");
  const [alert, setAlert] = useState<{
    type: "error" | "success" | "info" | "warning";
    text: string;
  } | null>(null);
  const [proofFile, setProofFile] = useState<UploadFile[]>([]);
  const [previewMediaId, setPreviewMediaId] = useState<number | null>(null);
  const [displayDescription, setDisplayDescription] = useState("");

  const responseType = watch("type");
  const complaintIsClosed = assignment
    ? isComplaintClosed(assignment.complaint.status)
    : false;

  useEffect(() => {
    const controller = new AbortController();
    const baseDescription = assignment?.complaint.description ?? "";
    setDisplayDescription(baseDescription);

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
          setDisplayDescription(result.translatedText ?? baseDescription);
        }
      } catch (error) {
        if (error instanceof Error && error.name !== "AbortError") {
          console.error("Failed to translate complaint description:", error);
        }
      }
    }

    void translateDescription();

    return () => controller.abort();
  }, [assignment?.complaint.description, language]);

  const loadAssignment = useCallback(async () => {
    if (!token) {
      setLoading(false);
      setAlert({ type: "error", text: t("officer.error.invalidToken") });
      return;
    }

    setLoading(true);
    setAlert(null);

    const result = await getOfficerAssignmentByTokenAction(token);

    if (!result.ok) {
      setAssignment(null);
      setAlert({
        type: "error",
        text: result.error ?? t("officer.error.invalidToken"),
      });
      setLoading(false);
      return;
    }

    setAssignment(result.assignment);
    setLoading(false);
  }, [t, token]);

  useEffect(() => {
    void loadAssignment();
  }, [loadAssignment]);

  const sortedResponses = useMemo(() => {
    if (!assignment) {
      return [];
    }

    return [...assignment.responses].sort(
      (left, right) =>
        new Date(right.createdAt).getTime() -
        new Date(left.createdAt).getTime(),
    );
  }, [assignment]);

  const completedAssignmentsColumns = useMemo(
    () => [
      completedAssignmentColumnHelper.accessor("complaintId", {
        header: t("officer.completedTableComplaint"),
        cell: (info) => (
          <Link
            href={`/officer/${info.row.original.token}`}
            className="font-medium text-blue-600 hover:underline"
          >
            #{info.getValue()}
          </Link>
        ),
      }),
      completedAssignmentColumnHelper.accessor("subcategory", {
        header: t("officer.completedTableSubcategory"),
        cell: (info) => info.getValue() || "-",
      }),
      completedAssignmentColumnHelper.accessor("locality", {
        header: "Locality / Sublocality",
        cell: (info) =>
          [info.getValue(), info.row.original.sublocality]
            .filter(Boolean)
            .join(", ") || "-",
      }),
      completedAssignmentColumnHelper.accessor("status", {
        header: t("officer.completedTableStatus"),
        cell: (info) => formatLabel(info.getValue()),
      }),
    ],
    [t],
  );

  const notCompletedAssignments = useMemo(() => {
    return (assignment?.completedAssignments ?? []).filter(
      (assignment) => !isComplaintClosed(assignment.status),
    );
  }, [assignment?.completedAssignments]);

  const notCompletedAssignmentsTable = useReactTable({
    data: notCompletedAssignments,
    columns: completedAssignmentsColumns,
    getCoreRowModel: getCoreRowModel(),
  });

  async function onFinish(values: FormValues) {
    if (!assignment) {
      return;
    }

    setSubmitting(true);
    setAlert(null);

    let proofUrl: string | undefined;

    // Handle proof file upload if present
    if (proofFile.length > 0 && proofFile[0].originFileObj) {
      const file = proofFile[0].originFileObj as File;
      const formData = new FormData();
      formData.append("file", file);
      formData.append("assignmentId", String(assignment.id));

      try {
        const uploadResult = await uploadOfficerProofAction(formData);

        if (!uploadResult.ok) {
          throw new Error(uploadResult.error);
        }

        proofUrl = uploadResult.fileUrl;
      } catch (err) {
        setSubmitting(false);
        setAlert({
          type: "error",
          text: `File upload failed: ${err instanceof Error ? err.message : "Unknown error"}`,
        });
        return;
      }
    }

    let plannedCompletionDate: string | undefined;
    if (values.plannedCompletionDate && values.type === "WORK_IN_PROGESS") {
      plannedCompletionDate = values.plannedCompletionDate;
    }

    const result = await submitOfficerResponseAction({
      token,
      type: values.type as SubmitOfficerResponseInput["type"],
      message: values.message,
      proofUrl,
      plannedCompletionDate,
    });

    setSubmitting(false);

    if (!result.ok) {
      setAlert({
        type: "error",
        text: result.error ?? t("officer.error.respond"),
      });
      return;
    }

    setAlert({ type: "success", text: t("officer.success.respond") });
    resetForm({
      type: "RESOLVED",
      message: "",
      plannedCompletionDate: "",
    });
    setProofFile([]);

    await loadAssignment();
  }

  async function assignOfficer() {
    if (!assignment || !officerId) {
      return;
    }

    setAssigning(true);
    setAlert(null);

    const result = await assignOfficerByTokenAction({
      token,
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

    setOfficerId("");
    setAssignedOfficerToken(result.token);
    setAlert({
      type: "success",
      text: `${t("adminDetail.success.assign")} ${t("adminDetail.assignmentToken")}: ${result.token}`,
    });

    window.location.href = `/officer/${result.token}`;
  }

  if (loading) {
    return (
      <div className="mx-auto my-20 max-w-140">
        <Card>
          <Skeleton active paragraph={{ rows: 6 }} />
        </Card>
      </div>
    );
  }

  if (!assignment) {
    return (
      <div className="mx-auto my-20 max-w-140">
        <Alert
          type="error"
          showIcon
          title={alert?.text ?? t("officer.error.invalidToken")}
        />
      </div>
    );
  }

  return (
    <div>
      <div className="mb-4 text-xs text-gray-500">
        {t("officer.banner")} &rsaquo; {assignment.officer.name}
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
            title={
              <div className="flex flex-wrap items-center gap-3">
                <span className="font-bold text-[#1a3c6e]">
                  #{assignment.complaintId} - {assignment.complaint.category}
                </span>
                <span
                  className={`inline-flex items-center rounded-full border bg-gray-100 px-2.5 py-0.5 text-xs font-bold ${
                    STATUS_BADGE_CLASSES[assignment.complaint.status] ??
                    "border-gray-300 text-gray-900"
                  }`}
                >
                  {formatLabel(assignment.complaint.status)}
                </span>
              </div>
            }
            extra={
              <a
                href={`https://www.google.com/maps?layer=c&cbll=${assignment.complaint.lat},${assignment.complaint.lng}`}
                target="_blank"
                rel="noreferrer"
              >
                <Button size="small">{t("officer.openMap")}</Button>
              </a>
            }
          >
            <div className="flex gap-4">
              <DetailItem
                label={t("adminDetail.complainantName")}
                value={
                  assignment.complaint.user.name?.trim() ||
                  t("adminDetail.notProvided")
                }
              />
              <DetailItem
                label={t("adminDetail.mobile")}
                value={assignment.complaint.user.mobile}
              />
            </div>

            <div className="h-4" />

            <DetailItem
              label={t("adminDetail.address")}
              value={
                assignment.complaint.user.address?.trim() ||
                t("adminDetail.notProvided")
              }
            />

            <div className="h-4" />

            <div className="flex gap-4">
              <DetailItem
                label="Subcategory"
                value={assignment.complaint.subcategory || "N/A"}
              />
              <DetailItem
                label={t("officer.targetDate")}
                value={
                  assignment.complaint.plannedCompletionDate
                    ? new Date(
                        assignment.complaint.plannedCompletionDate,
                      ).toLocaleDateString("en-IN")
                    : "-"
                }
              />
            </div>

            <div className="h-4" />

            <div className="flex gap-4 flex-wrap">
              <DetailItem
                label={t("officer.coordinates")}
                value={`${assignment.complaint.lat}, ${assignment.complaint.lng}`}
              />
              <DetailItem
                label="Locality"
                value={assignment.complaint.locality || "-"}
              />
              <DetailItem
                label="Sublocality"
                value={assignment.complaint.sublocality || "-"}
              />
            </div>

            <div className="h-4" />

            <DetailItem
              label={t("officer.description")}
              value={displayDescription}
              multiline
            />

            {assignment.complaint.media.length > 0 && (
              <>
                <Divider>{t("officer.problemEvidence")}</Divider>
                <Row gutter={[12, 12]}>
                  {assignment.complaint.media.map((item) => (
                    <Col key={item.id} xs={24} sm={12} md={8}>
                      <Card
                        size="small"
                        className="rounded-md border-l-[3px] border-l-[#1a3c6e]"
                        classNames={{ body: "!p-2.5" }}
                      >
                        <Image
                          src={item.fileUrl}
                          alt={
                            item.fileUrl.split("/").pop() || "Complaint media"
                          }
                          width="100%"
                          className="aspect-4/3 max-h-35 rounded object-cover"
                          preview={{
                            open: previewMediaId === item.id,
                            onOpenChange: (open) =>
                              setPreviewMediaId(open ? item.id : null),
                            cover: (
                              <Space>
                                <EyeOutlined />
                                View
                              </Space>
                            ),
                          }}
                        />
                        <Button
                          block
                          className="mt-2 border-[#1a3c6e]! text-[#1a3c6e]!"
                          onClick={() => setPreviewMediaId(item.id)}
                        >
                          Open File
                        </Button>
                        <div className="mt-2 text-[11px] text-gray-500">
                          {item.fileUrl.split("/").pop()}
                        </div>
                      </Card>
                    </Col>
                  ))}
                </Row>
              </>
            )}

            {sortedResponses.length > 0 && (
              <>
                <Divider>Previous Responses</Divider>
                {sortedResponses.map((response) => (
                  <Card key={response.id} size="small" className="mb-2.5">
                    <div className="flex justify-between gap-3">
                      <strong>{assignment.officer.name}</strong>
                      <span
                        className={
                          RESPONSE_TEXT_CLASSES[response.type] ??
                          "text-gray-950"
                        }
                      >
                        {formatLabel(response.type)}
                      </span>
                    </div>
                    <div className="mt-1 text-xs text-gray-500">
                      {new Date(response.createdAt).toLocaleString()}
                    </div>
                    <div className="mt-2 whitespace-pre-wrap">
                      {response.message}
                    </div>
                    {response.proofUrl && (
                      <div className="mt-2">
                        <a
                          href={response.proofUrl}
                          target="_blank"
                          rel="noreferrer"
                        >
                          {t("adminDetail.viewProof")}
                        </a>
                      </div>
                    )}
                  </Card>
                ))}
              </>
            )}

            <Divider>{t("officer.completedTitle")}</Divider>
          </Card>
        </Col>

        <Col xs={24} lg={8}>
          {complaintIsClosed ? (
            <Card title={t("officer.completedEmpty")}>
              <Alert
                type="info"
                showIcon
                title={`Complaint is ${formatLabel(assignment.complaint.status)} and is now read-only.`}
                description="Officer reassignment and response submission are disabled for completed complaints."
              />
            </Card>
          ) : (
            <>
              <Card title={t("adminDetail.assignOfficer")} className="mb-4">
                <div>
                  <div className="mb-3 rounded border-l-[3px] border-l-[#1a3c6e] bg-[#f7f9fc] p-2.5">
                    <div className="text-xs text-gray-500">
                      {t("adminDetail.currentAssignedOfficer")}
                    </div>
                    <div className="mt-0.5 font-bold text-[#1a3c6e]">
                      {assignment.officer.name}
                    </div>
                    <div className="mt-0.5 text-xs text-gray-500">
                      {assignment.officer.department.name}
                    </div>
                  </div>

                  <div className="mb-3">
                    <label htmlFor="officerId" className="text-sm font-normal">
                      {t("adminDetail.changeOfficer")}
                    </label>
                    <select
                      id="officerId"
                      value={officerId || ""}
                      onChange={(e) => setOfficerId(e.target.value)}
                      className="w-full mt-2 p-2 border border-gray-300 rounded"
                    >
                      <option value="">
                        {t("adminDetail.selectOfficerReassignPlaceholder")}
                      </option>
                      {assignment.availableOfficers.map((officer) => (
                        <option key={officer.id} value={String(officer.id)}>
                          {officer.name} ({officer.designation}) -{" "}
                          {officer.department.name}
                        </option>
                      ))}
                    </select>
                  </div>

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
                    <div className="mt-3 text-xs text-gray-500">
                      {t("adminDetail.assignmentToken")}: {assignedOfficerToken}
                    </div>
                  )}
                </div>
              </Card>

              <Card title={t("officer.submitResponse")}>
                <FormProvider {...methods}>
                  <form onSubmit={handleSubmit(onFinish, onFormError)}>
                    <div className="mb-4">
                      <CustomMultiSelect<FormValues>
                        name="type"
                        title={t("officer.responseType")}
                        placeholder={t("officer.responseType")}
                        required
                        options={[
                          {
                            value: "RESOLVED",
                            label: `✅ ${t("officer.type.resolved")}`,
                          },
                          {
                            value: "QUERY",
                            label: `❓ ${t("officer.type.query")}`,
                          },
                          {
                            value: "REJECTED",
                            label: `❌ ${t("officer.type.rejected")}`,
                          },
                          {
                            value: "WORK_IN_PROGESS",
                            label: `🛠️ ${t("officer.type.workInProgess")}`,
                          },
                        ]}
                      />
                    </div>

                    {responseType === "WORK_IN_PROGESS" && (
                      <div className="mb-4">
                        <CustomDateSelect<FormValues>
                          name="plannedCompletionDate"
                          title={t("officer.targetDate")}
                          placeholder={t("officer.targetDatePlaceholder")}
                          required
                        />
                      </div>
                    )}

                    <div className="mb-4">
                      <CustomTextAreaInput<FormValues>
                        name="message"
                        title={t("officer.responseDetails")}
                        placeholder={t("officer.responsePlaceholder")}
                        required
                        maxlength={500}
                      />
                    </div>

                    <div className="mb-4">
                      <label className="text-sm font-normal">
                        {t("officer.proofOptional")}
                      </label>
                      <Upload
                        maxCount={1}
                        accept="image/*"
                        disabled={submitting}
                        fileList={proofFile}
                        beforeUpload={() => false}
                        onChange={({ fileList }) => {
                          if (
                            fileList.length > 0 &&
                            fileList[0].size! > 2 * 1024 * 1024
                          ) {
                            setAlert({
                              type: "error",
                              text: "File must be 2 MB or smaller",
                            });
                            return;
                          }
                          setProofFile(fileList);
                        }}
                        listType="picture"
                      >
                        <div className="rounded-md border border-dashed border-gray-300 p-5">
                          <p className="mb-2">
                            <InboxOutlined className="text-2xl text-[#1a3c6e]" />
                          </p>
                          <p>Click or drag image to this area</p>
                          <p className="text-xs text-gray-600">
                            Single image, max 2 MB
                          </p>
                        </div>
                      </Upload>
                    </div>

                    <Button
                      type="primary"
                      block
                      htmlType="submit"
                      loading={submitting}
                    >
                      {t("officer.submitButton")}
                    </Button>
                  </form>
                </FormProvider>
              </Card>
            </>
          )}
        </Col>
      </Row>

      {notCompletedAssignments.length > 0 && (
        <Row gutter={[20, 20]} className="mt-5">
          <Col xs={24}>
            <Card title={t("officer.notCompletedComplaints")}>
              <div className="overflow-x-auto">
                <table className="w-full border-collapse">
                  <thead>
                    {notCompletedAssignmentsTable
                      .getHeaderGroups()
                      .map((headerGroup) => (
                        <tr
                          key={headerGroup.id}
                          className="border-b border-gray-200"
                        >
                          {headerGroup.headers.map((header) => (
                            <th
                              key={header.id}
                              className="bg-gray-50 px-3 py-3 text-left font-semibold"
                            >
                              {flexRender(
                                header.column.columnDef.header,
                                header.getContext(),
                              )}
                            </th>
                          ))}
                        </tr>
                      ))}
                  </thead>
                  <tbody>
                    {notCompletedAssignmentsTable
                      .getRowModel()
                      .rows.map((row, index) => (
                        <tr
                          key={row.id}
                          className={`border-b border-gray-200 ${
                            index % 2 === 0 ? "bg-white" : "bg-gray-50"
                          }`}
                        >
                          {row.getVisibleCells().map((cell) => (
                            <td key={cell.id} className="p-3 text-sm">
                              {flexRender(
                                cell.column.columnDef.cell,
                                cell.getContext(),
                              )}
                            </td>
                          ))}
                        </tr>
                      ))}
                  </tbody>
                </table>
              </div>
            </Card>
          </Col>
        </Row>
      )}
    </div>
  );
}
