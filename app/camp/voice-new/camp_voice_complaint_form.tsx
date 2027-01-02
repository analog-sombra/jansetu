"use client";

import { useEffect, useState } from "react";
import { Alert, Button, Card, Divider, Spin, Steps, Table, Tag, Typography, Upload } from "antd";
import { InboxOutlined } from "@ant-design/icons";
import type { UploadFile, UploadProps } from "antd";
import type { TableColumnsType } from "antd";
import type { RcFile } from "antd/es/upload/interface";
import { FormProvider, Resolver, useForm, useWatch } from "react-hook-form";
import { valibotResolver } from "@hookform/resolvers/valibot";
import { useLanguage } from "@/components/provider/language_provider";
import { OptionValue } from "@/model/main";
import {
  addCampComplaintMediaAction,
  CitizenComplaintListItem,
  createCampComplaintAction,
  getCitizenComplaintsByMobileAction,
  getCitizenComplaintSummaryAction,
  getCitizenByMobileAction,
} from "@/actions/camp";
import {
  CategoryWithSubcategories,
  getCategoriesWithSubcategoriesAction,
} from "@/actions/user/getCategoriesAction";
import {
  SubLocalityWithLocality,
  getSublocalitieslAction,
} from "@/actions/user/getSublocalitieslAction";
import {
  campComplaintValidationForm,
  campComplaintValidationSchema,
} from "@/schema/campComplaintValidationSchema";
import { CustomMultiSelect } from "@/components/inputfields/multiselect";
import { CustomTextAreaInput } from "@/components/inputfields/textareainput";
import { CustomTextInput } from "@/components/inputfields/textinput";
import { onFormError } from "@/utils/method";
import { useRouter } from "next/navigation";
import { VoiceDictation } from "@/components/voice_dictation";

const { Title, Text } = Typography;
const { Dragger } = Upload;
const MAX_FILE_SIZE_BYTES = 2 * 1024 * 1024;
const MAX_IMAGE_COUNT = 10;

type VoiceComplaintAnalysis = {
  categoryId: number | null;
  subcategoryId: number | null;
  description: string;
  spokenAddress: string | null;
  affectedCitizensCount: number | null;
  confidence: {
    category: number;
    subcategory: number;
  };
};

type DetectedLocation = {
  latitude: number;
  longitude: number;
  address: string | null;
};

const STATUS_COLORS: Record<string, string> = {
  PENDING: "orange",
  IN_PROGRESS: "blue",
  WORK_IN_PROGRESS: "cyan",
  QUERY_RAISED: "volcano",
  RESOLVED: "green",
  REJECTED: "red",
  ESCALATED: "purple",
  CLOSED: "default",
  AUTO_CLOSED: "default",
};

export default function CampVoiceComplaintForm() {
  const voiceFirst = true;
  const router = useRouter();
  const { language, t } = useLanguage();
  const [categories, setCategories] = useState<CategoryWithSubcategories[]>([]);
  const [sublocalities, setSublocalities] = useState<SubLocalityWithLocality[]>([]);
  const [loadingCategories, setLoadingCategories] = useState(true);
  const [loadingSublocalities, setLoadingSublocalities] = useState(true);
  const [loading, setLoading] = useState(false);
  const [lookupLoading, setLookupLoading] = useState(false);
  const [citizenFound, setCitizenFound] = useState<null | boolean>(null);
  const [citizenFieldsLocked, setCitizenFieldsLocked] = useState(false);
  const [summaryLoading, setSummaryLoading] = useState(false);
  const [complaintsLoading, setComplaintsLoading] = useState(false);
  const [complaintSummary, setComplaintSummary] = useState<{
    total: number;
    resolved: number;
    pending: number;
    closed: number;
  } | null>(null);
  const [citizenComplaints, setCitizenComplaints] = useState<
    CitizenComplaintListItem[]
  >([]);
  const [mediaFiles, setMediaFiles] = useState<UploadFile[]>([]);
  const [alert, setAlert] = useState<{
    type: "error" | "success" | "info";
    text: string;
  } | null>(null);
  const [voiceStep, setVoiceStep] = useState(0);
  const [voiceTranscript, setVoiceTranscript] = useState("");
  const [voiceAnalysisLoading, setVoiceAnalysisLoading] = useState(false);

  const uploadProps: UploadProps = {
    accept: "image/*",
    multiple: true,
    fileList: mediaFiles,
    disabled: loading,
    showUploadList: {
      showPreviewIcon: false,
    },
    beforeUpload: (file) => {
      if (!file.type.startsWith("image/")) {
        setAlert({ type: "error", text: "Only image files are allowed." });
        return Upload.LIST_IGNORE;
      }

      if (file.size > MAX_FILE_SIZE_BYTES) {
        setAlert({ type: "error", text: "Each image must be 2 MB or smaller." });
        return Upload.LIST_IGNORE;
      }

      return false;
    },
    onChange: ({ fileList }) => {
      const limitedFiles = fileList.slice(0, MAX_IMAGE_COUNT);
      if (fileList.length > MAX_IMAGE_COUNT) {
        setAlert({ type: "error", text: "You can upload up to 10 images." });
      }
      setMediaFiles(limitedFiles);
    },
  };

  async function uploadComplaintMedia(complaintId: number) {
    const files: RcFile[] = mediaFiles.flatMap((item) =>
      item.originFileObj ? [item.originFileObj] : [],
    );

    if (files.length === 0) {
      return { ok: true };
    }

    const formData = new FormData();
    formData.append("complaintId", String(complaintId));
    for (const file of files) {
      formData.append("files", file);
    }

    return addCampComplaintMediaAction(formData);
  }

  const methods = useForm<campComplaintValidationForm>({
    defaultValues: {
      mobile: "",
      name: "",
      address: "",
      aadhaar: "",
      voterId: "",
      categoryId: "0",
      subcategoryId: "0",
      description: "",
      complaintAddress: "",
      affectedCitizensCount: "1",
      sublocalityId: "0",
      lat: "",
      lng: "",
    },
    resolver: valibotResolver(
      campComplaintValidationSchema,
    ) as Resolver<campComplaintValidationForm>,
  });

  const {
    handleSubmit,
    setValue,
    setFocus,
    getValues,
    reset,
    formState: { errors },
  } = methods;

  const selectedCategoryIdRaw = useWatch({ control: methods.control, name: "categoryId" });
  const selectedSubcategoryIdRaw = useWatch({ control: methods.control, name: "subcategoryId" });
  const watchedName = useWatch({ control: methods.control, name: "name" });
  const watchedAddress = useWatch({ control: methods.control, name: "address" });
  const watchedVoterId = useWatch({ control: methods.control, name: "voterId" });
  const selectedCategoryId: string = String(selectedCategoryIdRaw || "0");
  const selectedSubcategoryId: string = String(selectedSubcategoryIdRaw || "0");
  const citizenMissingBasicInfo =
    citizenFound === true &&
    (!(watchedName ?? "").trim() ||
      !(watchedAddress ?? "").trim() ||
      !(watchedVoterId ?? "").trim());

  const complaintColumns: TableColumnsType<CitizenComplaintListItem> = [
    {
      title: t("dashboard.table.refNo"),
      dataIndex: "id",
      key: "id",
      width: 92,
      render: (id: number) => <Text strong>#{id}</Text>,
    },
    {
      title: t("dashboard.table.category"),
      dataIndex: "category",
      key: "category",
      width: 140,
    },
    {
      title: t("newComplaint.subcategory"),
      dataIndex: "subcategory",
      key: "subcategory",
      width: 140,
      render: (value: string | null) => value ?? "-",
    },
    {
      title: t("dashboard.table.locality"),
      dataIndex: "locality",
      key: "locality",
      width: 120,
      render: (value: string | null) => value ?? "-",
    },
    {
      title: t("dashboard.table.sublocality"),
      dataIndex: "sublocality",
      key: "sublocality",
      width: 120,
      render: (value: string | null) => value ?? "-",
    },
    {
      title: t("dashboard.table.status"),
      dataIndex: "status",
      key: "status",
      width: 130,
      render: (status: string) => (
        <Tag color={STATUS_COLORS[status] ?? "default"}>
          {status.replaceAll("_", " ")}
        </Tag>
      ),
    },
    {
      title: t("dashboard.table.filedOn"),
      dataIndex: "createdAt",
      key: "createdAt",
      width: 130,
      render: (createdAt: string) => new Date(createdAt).toLocaleDateString("en-IN"),
    },
    {
      title: t("dashboard.table.action"),
      key: "action",
      width: 100,
      render: (_, record) => (
        <Button
          size="small"
          onClick={() => router.push(`/camp/complaints/${record.id}`)}
          style={{ borderColor: "#1a3c6e", color: "#1a3c6e" }}
        >
          {t("mlaCluster.view")}
        </Button>
      ),
    },
  ];

  // Load categories and sublocalities on mount
  useEffect(() => {
    let disposed = false;

    async function loadData() {
      setLoadingCategories(true);
      setLoadingSublocalities(true);
      try {
        const [categoriesResult, sublocalitieslResult] = await Promise.all([
          getCategoriesWithSubcategoriesAction(),
          getSublocalitieslAction(),
        ]);

        if (!disposed) {
          if (categoriesResult.ok) {
            setCategories(categoriesResult.categories);
            
          }

          if (sublocalitieslResult.ok) {
            setSublocalities(sublocalitieslResult.sublocalities);
          }
        }
      } finally {
        if (!disposed) {
          setLoadingCategories(false);
          setLoadingSublocalities(false);
        }
      }
    }

    void loadData();

    return () => {
      disposed = true;
    };
  }, [setValue]);

  // Find the selected category object
  const selectedCategoryObj: CategoryWithSubcategories | undefined = categories.find(
    (cat) => cat.id === Number(selectedCategoryId)
  );

  const categoryOptions: OptionValue[] = categories.map((category) => ({
    value: String(category.id),
    label: category.name,
  }));

  const subcategoryOptions: OptionValue[] = (
    selectedCategoryObj?.subcategories ?? []
  ).map((subcategory) => ({
    value: String(subcategory.id),
    label: subcategory.name,
  }));

  const sublocalityOptions: OptionValue[] = sublocalities.map((sublocality) => ({
    value: String(sublocality.id),
    label: `${sublocality.name} (${sublocality.locality.name})`,
  }));

  function applyVoiceTranscript(transcript: string) {
    setVoiceTranscript(transcript);
    setValue("description", transcript, {
      shouldDirty: true,
      shouldValidate: true,
    });
  }

  async function analyzeVoiceComplaint(
    transcript: string,
  ): Promise<VoiceComplaintAnalysis> {
    const response = await fetch("/api/camp/voice-complaint-analyze", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ transcript, language }),
    });
    const result = (await response.json().catch(() => null)) as
      | (VoiceComplaintAnalysis & { error?: string })
      | { error: string }
      | null;

    if (!response.ok || !result || "error" in result) {
      throw new Error(
        result && "error" in result
          ? result.error
          : "Voice analysis failed. Please try again.",
      );
    }

    return result;
  }

  function distanceInKm(
    fromLatitude: number,
    fromLongitude: number,
    toLatitude: number,
    toLongitude: number,
  ) {
    const radians = (degrees: number) => (degrees * Math.PI) / 180;
    const latitudeDelta = radians(toLatitude - fromLatitude);
    const longitudeDelta = radians(toLongitude - fromLongitude);
    const value =
      Math.sin(latitudeDelta / 2) ** 2 +
      Math.cos(radians(fromLatitude)) *
        Math.cos(radians(toLatitude)) *
        Math.sin(longitudeDelta / 2) ** 2;
    return 6371 * 2 * Math.atan2(Math.sqrt(value), Math.sqrt(1 - value));
  }

  function selectNearestSublocality(latitude: number, longitude: number) {
    const candidates = sublocalities.flatMap((sublocality) => {
      if (
        sublocality.latitude === null ||
        sublocality.longitude === null ||
        !Number.isFinite(sublocality.latitude) ||
        !Number.isFinite(sublocality.longitude)
      ) {
        return [];
      }

      return [
        {
          sublocality,
          distance: distanceInKm(
            latitude,
            longitude,
            sublocality.latitude,
            sublocality.longitude,
          ),
        },
      ];
    });

    const nearest = candidates.sort((a, b) => a.distance - b.distance)[0];
    if (nearest && nearest.distance <= 25) {
      setValue("sublocalityId", String(nearest.sublocality.id), {
        shouldValidate: true,
        shouldDirty: true,
      });
    }
  }

  async function detectCurrentLocation(): Promise<DetectedLocation> {
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      throw new Error("Current location is not supported by this browser.");
    }

    const position = await new Promise<GeolocationPosition>(
      (resolve, reject) => {
        navigator.geolocation.getCurrentPosition(resolve, reject, {
          enableHighAccuracy: true,
          timeout: 12000,
          maximumAge: 30000,
        });
      },
    );
    const latitude = position.coords.latitude;
    const longitude = position.coords.longitude;

    const response = await fetch(
      `/api/camp/reverse-geocode?lat=${encodeURIComponent(latitude)}&lng=${encodeURIComponent(longitude)}&language=${language}`,
    );
    const result = (await response.json().catch(() => null)) as
      | { address: string | null; error?: string }
      | null;

    return {
      latitude,
      longitude,
      address: result?.address ?? null,
    };
  }

  function applyDetectedLocation(location: DetectedLocation) {
    setValue("lat", location.latitude.toFixed(6), {
      shouldValidate: true,
      shouldDirty: true,
    });
    setValue("lng", location.longitude.toFixed(6), {
      shouldValidate: true,
      shouldDirty: true,
    });
    selectNearestSublocality(location.latitude, location.longitude);
    if (location.address && !(getValues("complaintAddress") ?? "").trim()) {
      setValue("complaintAddress", location.address, {
        shouldValidate: true,
        shouldDirty: true,
      });
    }
  }

  async function prepareVoiceReview() {
    const transcript = voiceTranscript.trim();
    if (transcript.length < 20) {
      setAlert({ type: "error", text: t("camp.voice.describeFirst") });
      return;
    }

    setAlert(null);
    setVoiceAnalysisLoading(true);
    const [analysisResult, locationResult] = await Promise.allSettled([
      analyzeVoiceComplaint(transcript),
      detectCurrentLocation(),
    ]);

    if (analysisResult.status === "fulfilled") {
      const analysis = analysisResult.value;
      if (analysis.categoryId) {
        setValue("categoryId", String(analysis.categoryId), {
          shouldValidate: true,
          shouldDirty: true,
        });
      }
      if (analysis.subcategoryId) {
        setValue("subcategoryId", String(analysis.subcategoryId), {
          shouldValidate: true,
          shouldDirty: true,
        });
      }
      setValue("description", analysis.description, {
        shouldValidate: true,
        shouldDirty: true,
      });
      if (analysis.spokenAddress) {
        setValue("complaintAddress", analysis.spokenAddress, {
          shouldValidate: true,
          shouldDirty: true,
        });
      }
      if (analysis.affectedCitizensCount) {
        setValue(
          "affectedCitizensCount",
          String(analysis.affectedCitizensCount),
          { shouldValidate: true, shouldDirty: true },
        );
      }
    }

    if (locationResult.status === "fulfilled") {
      applyDetectedLocation(locationResult.value);
    }

    setVoiceAnalysisLoading(false);

    if (analysisResult.status === "rejected") {
      setAlert({
        type: "error",
        text:
          analysisResult.reason instanceof Error
            ? analysisResult.reason.message
            : "Voice analysis failed. Please try again.",
      });
      return;
    }

    setVoiceStep(2);
    if (locationResult.status === "rejected") {
      setAlert({
        type: "info",
        text: "The complaint was analyzed, but current location could not be detected. Select the location manually.",
      });
    }
  }

  async function nextVoiceStep() {
    setAlert(null);
    if (voiceStep === 0) {
      if (!/^\d{10}$/.test((getValues("mobile") ?? "").trim())) {
        setAlert({ type: "error", text: t("login.validation.mobileInvalid") });
        return;
      }
      if (citizenFound === null) {
        setAlert({ type: "error", text: t("camp.voice.searchFirst") });
        return;
      }
      setVoiceStep(1);
      return;
    }

    await prepareVoiceReview();
  }

  const voiceMissingFields = voiceFirst
    ? [
        Number(getValues("categoryId")) <= 0 && t("newComplaint.category"),
        Number(getValues("subcategoryId")) <= 0 &&
          t("newComplaint.subcategory"),
        (getValues("description") ?? "").trim().length < 20 &&
          t("newComplaint.description"),
        (getValues("complaintAddress") ?? "").trim().length < 10 &&
          t("camp.voice.address"),
        !/^[1-9]\d*$/.test((getValues("affectedCitizensCount") ?? "").trim()) &&
          t("newComplaint.affectedCitizensCount"),
        Number(getValues("sublocalityId")) <= 0 &&
          t("camp.voice.sublocality"),
        !getValues("lat") && t("newComplaint.latitude"),
        !getValues("lng") && t("newComplaint.longitude"),
      ].filter((item): item is string => Boolean(item))
    : [];

  useEffect(() => {
    if (!selectedCategoryObj) return;
    
    const allowedSubcategoryIds = selectedCategoryObj.subcategories.map((s: { id: number; name: string }) => String(s.id));
    const currentSubcategoryId = String(selectedSubcategoryId || "0");
    if (!allowedSubcategoryIds.includes(currentSubcategoryId)) {
      setValue("subcategoryId", "0", {
        shouldValidate: true,
      });
    }
  }, [selectedCategoryId, selectedSubcategoryId, selectedCategoryObj, setValue]);

  function handleFillBasicDetails() {
    setCitizenFieldsLocked(false);

    const name = (getValues("name") ?? "").trim();
    const address = (getValues("address") ?? "").trim();
    const voterId = (getValues("voterId") ?? "").trim();

    if (!name) {
      setFocus("name");
      return;
    }

    if (!address) {
      setFocus("address");
      return;
    }

    if (!voterId) {
      setFocus("voterId");
      return;
    }

    setFocus("name");
  }

  async function pickLocation() {
    setAlert(null);
    try {
      const location = await detectCurrentLocation();
      applyDetectedLocation(location);
      if (!location.address) {
        setAlert({
          type: "info",
          text: "Coordinates and nearest sublocality were detected. Please enter the exact address manually.",
        });
      }
    } catch (error) {
      setAlert({
        type: "error",
        text:
          error instanceof Error
            ? error.message
            : "Current location could not be detected.",
      });
    }
  }

  async function lookupCitizen() {
    const mobile = getValues("mobile");

    if (!/^\d{10}$/.test((mobile ?? "").trim())) {
      setAlert({ type: "error", text: t("login.validation.mobileInvalid") });
      return;
    }

    setLookupLoading(true);
    setAlert(null);

    const result = await getCitizenByMobileAction(mobile);

    setLookupLoading(false);

    if (!result.ok) {
      setCitizenFound(null);
      setCitizenFieldsLocked(false);
      setComplaintSummary(null);
      setCitizenComplaints([]);
      setAlert({ type: "error", text: result.error });
      return;
    }

    if (!result.found) {
      setCitizenFound(false);
      setCitizenFieldsLocked(false);
      setComplaintSummary(null);
      setCitizenComplaints([]);
      setValue("name", "");
      setValue("address", "");
      setValue("aadhaar", "");
      setValue("voterId", "");
      setAlert({ type: "info", text: t("camp.lookup.notFound") });
      return;
    }

    setCitizenFound(true);
    const missingBasicInfo =
      !result.user.name.trim() ||
      !result.user.address.trim() ||
      !result.user.voterId.trim();

    setCitizenFieldsLocked(!missingBasicInfo);
    setValue("name", result.user.name, { shouldValidate: true });
    setValue("address", result.user.address, { shouldValidate: true });
    setValue("aadhaar", result.user.aadhaar, { shouldValidate: true });
    setValue("voterId", result.user.voterId, { shouldValidate: true });
    setAlert({
      type: missingBasicInfo ? "info" : "success",
      text: missingBasicInfo ? t("camp.lookup.basicMissing") : t("camp.lookup.found"),
    });

    setSummaryLoading(true);
    setComplaintsLoading(true);
    const [summaryResult, complaintsResult] = await Promise.all([
      getCitizenComplaintSummaryAction(mobile),
      getCitizenComplaintsByMobileAction(mobile),
    ]);
    setSummaryLoading(false);
    setComplaintsLoading(false);

    if (summaryResult.ok && summaryResult.found) {
      setComplaintSummary(summaryResult.summary);
    } else {
      setComplaintSummary(null);
    }

    if (complaintsResult.ok && complaintsResult.found) {
      setCitizenComplaints(complaintsResult.complaints);
    } else {
      setCitizenComplaints([]);
    }
  }

  async function onSubmit(values: campComplaintValidationForm) {
    setLoading(true);
    setAlert(null);

    const result = await createCampComplaintAction({
      citizen: {
        mobile: values.mobile,
        name: values.name ?? "",
        address: values.address ?? "",
        aadhaar: values.aadhaar,
        voterId: values.voterId ?? "",
      },
      complaint: {
        categoryId: Number(values.categoryId),
        subcategoryId: Number(values.subcategoryId),
        description: values.description,
        complaintAddress: values.complaintAddress,
        affectedCitizensCount: values.affectedCitizensCount,
        sublocalityId: Number(values.sublocalityId),
        lat: values.lat,
        lng: values.lng,
      },
    });

    if (!result.ok) {
      setLoading(false);
      setAlert({ type: "error", text: result.error });
      return;
    }

    if (result.complaintId && mediaFiles.length > 0) {
      const uploadResult = await uploadComplaintMedia(result.complaintId);

      if (!uploadResult.ok) {
        setLoading(false);
        setAlert({
          type: "error",
          text: `Complaint #${result.complaintId} submitted, but image upload failed. ${uploadResult.error ?? "Please try again."}`,
        });
        return;
      }
    }

    setLoading(false);

    setAlert({
      type: "success",
      text: result.createdNewUser
        ? `${t("camp.create.success")} #${result.complaintId}. ${t("camp.create.userCreated")}`
        : `${t("camp.create.success")} #${result.complaintId}. ${t("camp.create.userUpdated")}`,
    });

    if (result.clusterId) {
      setAlert({
        type: "success",
        text:
          (result.createdNewUser
            ? `${t("camp.create.success")} #${result.complaintId}. ${t("camp.create.userCreated")}`
            : `${t("camp.create.success")} #${result.complaintId}. ${t("camp.create.userUpdated")}`) +
          ` Cluster: ${result.clusterId} (${result.clusterComplaintCount ?? 1} complaints)`,
      });
    }

    setCitizenFound(null);
    setCitizenFieldsLocked(false);
    setComplaintSummary(null);
    setCitizenComplaints([]);
    
    reset({
      mobile: "",
      name: "",
      address: "",
      aadhaar: "",
      voterId: "",
      categoryId: "0",
      subcategoryId: "0",
      description: "",
      complaintAddress: "",
      affectedCitizensCount: "1",
      sublocalityId: "0",
      lat: "",
      lng: "",
    });
    setVoiceTranscript("");
    setMediaFiles([]);
    router.push(`/camp/complaints/${result.complaintId}`);
  }

  return (
    <div className="camp-complaint-page" style={{ maxWidth: 1280, margin: "0 auto" }}>
      <div
        className="camp-complaint-header"
        style={{
          background: "linear-gradient(135deg, #12294a 0%, #1a3c6e 100%)",
          borderRadius: "6px 6px 0 0",
          padding: "24px 28px",
        }}
      >
        <Title level={4} style={{ color: "#fff", margin: 0, letterSpacing: "0.02em" }}>
          {t("camp.new.title")}
        </Title>
        <Text style={{ color: "rgba(255,255,255,0.65)", fontSize: 12, display: "block", marginTop: 4 }}>
          {t("camp.new.subtitle")}
        </Text>
      </div>

      <Card
        className="camp-complaint-card"
        style={{
          borderRadius: "0 0 6px 6px",
          borderTop: 0,
          boxShadow: "0 8px 32px rgba(0,0,0,0.10)",
        }}
      >
        {loadingCategories || loadingSublocalities ? (
          <div style={{ display: "flex", justifyContent: "center", padding: "40px 0" }}>
            <Spin size="large" description="Loading data..." />
          </div>
        ) : (
          <>
            {alert && (
              <Alert
                type={alert.type}
                title={alert.text}
                showIcon
                closable
                style={{ marginBottom: 24 }}
                onClose={() => setAlert(null)}
              />
            )}

        <div className="grid grid-cols-1 gap-6">
          <div>
        <FormProvider {...methods}>
          <form onSubmit={handleSubmit(onSubmit, onFormError)}>
            {voiceFirst && (
              <>
                <Steps
                  current={voiceStep}
                  size="small"
                  responsive
                  items={[
                    { title: t("camp.voice.stepCitizen") },
                    { title: t("camp.voice.stepSpeak") },
                    { title: t("camp.voice.stepReview") },
                  ]}
                />
                <Divider />
              </>
            )}

            {voiceFirst && voiceStep === 0 && (
              <Alert
                type="info"
                showIcon
                title={t("camp.voice.citizenGuide")}
                style={{ marginBottom: 16 }}
              />
            )}

            {(!voiceFirst || voiceStep === 0) && (
              <>
            <Divider>{t("camp.citizen.section")}</Divider>

            <div className="mb-3 camp-form-group">
              <div className="camp-form-row camp-form-row-citizen">
              <div style={{ flex: "1.3 1 0" }}>
                <CustomTextInput<campComplaintValidationForm>
                  name="mobile"
                  title={t("camp.citizen.mobile")}
                  placeholder={t("login.mobilePlaceholder")}
                  required
                  onlynumber
                  maxlength={10}
                  disable={citizenFieldsLocked}
                />
              </div>
              <div className="camp-lookup-button" style={{ flex: "0.9 1 0", paddingTop: 20 }}>
                <Button
                  block
                  size="medium"
                  loading={lookupLoading}
                  onClick={() => {
                    void lookupCitizen();
                  }}
                  style={{
                    borderColor: "#1a3c6e",
                    color: "#1a3c6e",
                    fontWeight: 700,
                  }}
                >
                  {t("camp.lookup.button")}
                </Button>
              </div>
              <div style={{ flex: "1.4 1 0" }}>
              <CustomTextInput<campComplaintValidationForm>
                name="name"
                title={t("register.nameLabel")}
                placeholder={t("register.namePlaceholder")}
                maxlength={120}
                disable={citizenFieldsLocked}
              />
              </div>

              <div style={{ flex: "1 1 0" }}>
                <CustomTextInput<campComplaintValidationForm>
                  name="aadhaar"
                  title={t("register.aadhaarLabel")}
                  placeholder={t("register.aadhaarPlaceholder")}
                  onlynumber
                  maxlength={12}
                  disable={citizenFieldsLocked}
                />
              </div>

              <div style={{ flex: "1 1 0" }}>
                <CustomTextInput<campComplaintValidationForm>
                  name="voterId"
                  title={t("register.voterIdLabel")}
                  placeholder={t("register.voterIdPlaceholder")}
                  maxlength={30}
                  disable={citizenFieldsLocked}
                />
              </div>
              </div>
            </div>

            <div className="mb-3">
              <CustomTextAreaInput<campComplaintValidationForm>
                name="address"
                title={t("register.addressLabel")}
                placeholder={t("register.addressPlaceholder")}
                required={false}
                maxlength={500}
                disable={citizenFieldsLocked}
              />
            </div>

            {citizenFieldsLocked && (
              <div className="mb-3 flex flex-wrap items-center gap-3">
                <Text type="secondary" style={{ fontSize: 12 }}>
                  {t("camp.lookup.locked")}
                </Text>
                <Button
                  size="small"
                  type="default"
                  onClick={() => setCitizenFieldsLocked(false)}
                >
                  {t("camp.lookup.change")}
                </Button>
              </div>
            )}

            {citizenFound && citizenMissingBasicInfo && (
              <div className="mb-3 flex flex-wrap items-center gap-3">
                <Text type="warning" style={{ fontSize: 12 }}>
                  {t("camp.lookup.basicMissing")}
                </Text>
                <Button
                  size="small"
                  type="primary"
                  onClick={handleFillBasicDetails}
                >
                  {t("camp.lookup.fillBasic")}
                </Button>
              </div>
            )}

            {citizenFound === false && (
              <div className="mb-3 flex flex-wrap items-center gap-3">
                <Text type="secondary" style={{ fontSize: 12 }}>
                  {t("camp.lookup.notFound")}
                </Text>
                <Button
                  size="small"
                  type="primary"
                  onClick={() => {
                    setCitizenFieldsLocked(false);
                    setFocus("name");
                  }}
                >
                  {t("camp.lookup.addDetails")}
                </Button>
              </div>
            )}
              </>
            )}

            {voiceFirst && voiceStep === 1 && (
              <div style={{ marginBottom: 20 }}>
                <Alert
                  type="info"
                  showIcon
                  title={t("camp.voice.speakGuideTitle")}
                  description={t("camp.voice.speakGuide")}
                  style={{ marginBottom: 16 }}
                />
                <VoiceDictation
                  value={voiceTranscript}
                  disabled={loading || voiceAnalysisLoading}
                  onChange={applyVoiceTranscript}
                />
                <Text type="secondary" style={{ display: "block", fontSize: 13 }}>
                  {voiceTranscript
                    ? voiceTranscript
                    : t("camp.voice.transcriptEmpty")}
                </Text>
              </div>
            )}

            {(!voiceFirst || voiceStep === 2) && (
              <>
            <Divider>{t("camp.complaint.section")}</Divider>

            {voiceFirst && (
              <Alert
                type={voiceMissingFields.length ? "warning" : "success"}
                showIcon
                title={
                  voiceMissingFields.length
                    ? t("camp.voice.reviewFix")
                    : t("camp.voice.reviewReady")
                }
                description={
                  voiceMissingFields.length
                    ? voiceMissingFields.join(" • ")
                    : t("camp.voice.reviewHint")
                }
                style={{ marginBottom: 16 }}
              />
            )}

            <div className="mb-3 camp-form-group">
              <div className="camp-form-row camp-form-row-complaint">
              <div style={{ flex: "1 1 0" }}>
                <CustomMultiSelect<campComplaintValidationForm>
                  name="categoryId"
                  title={t("newComplaint.category")}
                  placeholder={t("newComplaint.validation.category")}
                  required
                  options={categoryOptions}
                />
              </div>

              <div style={{ flex: "1 1 0" }}>
                <CustomMultiSelect<campComplaintValidationForm>
                  name="subcategoryId"
                  title={t("newComplaint.subcategory")}
                  placeholder={t("newComplaint.validation.subcategory")}
                  required
                  options={subcategoryOptions}
                />
              </div>

              <div style={{ flex: "1 1 0" }}>
                <CustomTextInput<campComplaintValidationForm>
                  name="affectedCitizensCount"
                  title={t("newComplaint.affectedCitizensCount")}
                  placeholder="e.g. 12"
                  required
                  onlynumber
                />
              </div>
              </div>
            </div>

            <div className="mb-3">
              <CustomTextAreaInput<campComplaintValidationForm>
                name="description"
                title={t("newComplaint.description")}
                placeholder={t("newComplaint.descriptionPlaceholder")}
                required
                maxlength={1000}
              />
            </div>

            <div className="mb-3">
              <CustomTextAreaInput<campComplaintValidationForm>
                name="complaintAddress"
                title="Address"
                placeholder="Enter complete address (e.g., House No. 123, Street Name, Area, City)"
                required
                maxlength={500}
              />
            </div>

            <div className="mb-3 camp-form-group">
              <div className="camp-form-row camp-form-row-location">
              <div style={{ flex: "1.4 1 0" }}>
                <CustomMultiSelect<campComplaintValidationForm>
                  name="sublocalityId"
                  title="Sublocality"
                  placeholder="Select a sublocality"
                  required
                  options={sublocalityOptions}
                />
                {errors.sublocalityId && (
                  <p className="text-xs text-red-500">{errors.sublocalityId.message?.toString()}</p>
                )}
              </div>

              <div style={{ flex: "1 1 0" }}>
                <CustomTextInput<campComplaintValidationForm>
                  name="lat"
                  title={t("newComplaint.latitude")}
                  placeholder="e.g. 28.6139"
                  required
                  numdes
                />
              </div>

              <div style={{ flex: "1 1 0" }}>
                <CustomTextInput<campComplaintValidationForm>
                  name="lng"
                  title={t("newComplaint.longitude")}
                  placeholder="e.g. 77.2090"
                  required
                  numdes
                />
              </div>

              <div className="camp-location-button" style={{ flex: "0.9 1 0", paddingTop: 20 }}>
                <Button
                  block
                  size="medium"
                  onClick={() => void pickLocation()}
                  style={{
                    borderColor: "#1a3c6e",
                    color: "#1a3c6e",
                    fontWeight: 600,
                  }}
                >
                  {t("newComplaint.autoDetect")}
                </Button>
              </div>
              </div>
            </div>

            <Divider plain style={{ fontSize: 13, color: "#888", margin: "4px 0 16px" }}>
              Complaint Images
            </Divider>

            <div style={{ marginBottom: 16 }}>
              <Dragger {...uploadProps} listType="picture" maxCount={MAX_IMAGE_COUNT}>
                <p className="ant-upload-drag-icon">
                  <InboxOutlined style={{ color: "#1a3c6e" }} />
                </p>
                <p className="ant-upload-text">Click or drag images to this area to upload</p>
                <p className="ant-upload-hint">Supports multiple images. Each image must be 2 MB or smaller.</p>
              </Dragger>
              <Text style={{ color: "#666", fontSize: 12, display: "block", marginTop: 6 }}>
                {mediaFiles.length}/{MAX_IMAGE_COUNT} selected
              </Text>
            </div>
              </>
            )}

            {citizenFound !== null && (
              <Text type="secondary" style={{ fontSize: 12 }}>
                {citizenFound ? t("camp.lookup.willUpdate") : t("camp.lookup.willCreate")}
              </Text>
            )}

            {voiceFirst && voiceStep < 2 && (
              <div className="mt-3 flex flex-wrap gap-3">
                {voiceStep > 0 && (
                  <Button onClick={() => setVoiceStep((step) => step - 1)}>
                    {t("camp.voice.back")}
                  </Button>
                )}
                <Button
                  type="primary"
                  onClick={() => void nextVoiceStep()}
                  loading={voiceAnalysisLoading}
                  disabled={voiceAnalysisLoading}
                >
                  {voiceStep === 0
                    ? t("camp.voice.continueSpeak")
                    : t("camp.voice.continueReview")}
                </Button>
              </div>
            )}

            {(!voiceFirst || voiceStep === 2) && (
              <>
                {voiceFirst && (
                  <Button
                    className="mt-3"
                    onClick={() => setVoiceStep(1)}
                  >
                    {t("camp.voice.backSpeak")}
                  </Button>
                )}
                <button
                  type="submit"
                  disabled={loading || (voiceFirst && voiceMissingFields.length > 0)}
                  className="mt-3 h-11.5 w-full rounded bg-[#1a3c6e] text-[15px] font-bold text-white transition hover:bg-[#16335d] disabled:cursor-not-allowed disabled:opacity-70"
                >
                  {t("camp.create.button")}
                </button>
              </>
            )}
          </form>
        </FormProvider>
          </div>

          <div className="camp-summary-card">
            <Card
              size="small"
              style={{
                background: "#f8fbff",
                border: "1px solid #d6e4f5",
              }}
            >
              <div className="mb-3 flex items-center justify-between">
                <Text strong>{t("camp.lookup.summaryTitle")}</Text>
                {(summaryLoading || complaintsLoading) && <Spin size="small" />}
              </div>

              {citizenFound === null && (
                <Text type="secondary">{t("camp.lookup.summaryHint")}</Text>
              )}

              {citizenFound === false && (
                <Text type="secondary">{t("camp.lookup.notFound")}</Text>
              )}

              {citizenFound && (
                <>
                  <div className="mb-4 camp-summary-stats" style={{ display: "flex", gap: 8, flexWrap: "nowrap", overflowX: "auto" }}>
                    <Card size="small" styles={{ body: { padding: 8 } }} style={{ minWidth: 88, flex: "1 0 0" }}>
                      <Text type="secondary" style={{ fontSize: 12, display: "block" }}>
                        {t("camp.lookup.summary.total")}
                      </Text>
                      <Text strong style={{ fontSize: 16 }}>
                        {complaintSummary?.total ?? 0}
                      </Text>
                    </Card>
                    <Card size="small" styles={{ body: { padding: 8 } }} style={{ minWidth: 88, flex: "1 0 0" }}>
                      <Text type="secondary" style={{ fontSize: 12, display: "block" }}>
                        {t("camp.lookup.summary.resolved")}
                      </Text>
                      <Text strong style={{ fontSize: 16, color: "#1f8a34" }}>
                        {complaintSummary?.resolved ?? 0}
                      </Text>
                    </Card>
                    <Card size="small" styles={{ body: { padding: 8 } }} style={{ minWidth: 88, flex: "1 0 0" }}>
                      <Text type="secondary" style={{ fontSize: 12, display: "block" }}>
                        {t("camp.lookup.summary.pending")}
                      </Text>
                      <Text strong style={{ fontSize: 16, color: "#b26a00" }}>
                        {complaintSummary?.pending ?? 0}
                      </Text>
                    </Card>
                    <Card size="small" styles={{ body: { padding: 8 } }} style={{ minWidth: 88, flex: "1 0 0" }}>
                      <Text type="secondary" style={{ fontSize: 12, display: "block" }}>
                        {t("camp.lookup.summary.closed")}
                      </Text>
                      <Text strong style={{ fontSize: 16 }}>
                        {complaintSummary?.closed ?? 0}
                      </Text>
                    </Card>
                  </div>

                  <Divider style={{ margin: "10px 0" }} />
                  <Text strong style={{ display: "block", marginBottom: 8 }}>
                    {t("camp.lookup.historyTitle")}
                  </Text>
                  <Table<CitizenComplaintListItem>
                    columns={complaintColumns}
                    dataSource={citizenComplaints}
                    loading={complaintsLoading}
                    rowKey="id"
                    pagination={{ pageSize: 5, showSizeChanger: false }}
                    size="small"
                    scroll={{ x: 650 }}
                  />
                </>
              )}
            </Card>
          </div>
        </div>
        </>
        )}
      </Card>
    </div>
  );
}
