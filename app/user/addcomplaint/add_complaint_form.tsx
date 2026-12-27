"use client";

import { useEffect, useState } from "react";
import { InboxOutlined } from "@ant-design/icons";
import {
  Alert,
  Button,
  Card,
  Divider,
  Empty,
  Image,
  Modal,
  Spin,
  Typography,
  Upload,
} from "antd";
import type { UploadFile, UploadProps } from "antd";
import type { RcFile } from "antd/es/upload/interface";
import { FormProvider, Resolver, useForm, useWatch } from "react-hook-form";
import { valibotResolver } from "@hookform/resolvers/valibot";
import { useLanguage } from "@/components/provider/language_provider";
import {
  addComplaintAction,
  addComplaintMediaAction,
} from "@/actions/user/complaint";
import {
  CategoryWithSubcategories,
  getCategoriesWithSubcategoriesAction,
} from "@/actions/user/getCategoriesAction";
import {
  LocalityWithWard,
  getLocalitiesAction,
} from "@/actions/user/getLocalitiesAction";
import {
  SubLocalityWithLocality,
  getSublocalitieslAction,
} from "@/actions/user/getSublocalitieslAction";
import {
  complaintValidationForm,
  complaintValidationSchema,
} from "@/schema/complaintValidationSchema";
import { CustomMultiSelect } from "@/components/inputfields/multiselect";
import { CustomTextAreaInput } from "@/components/inputfields/textareainput";
import { CustomTextInput } from "@/components/inputfields/textinput";
import { onFormError } from "@/utils/method";
import { OptionValue } from "@/model/main";
import { useRouter } from "next/navigation";

const { Title, Text } = Typography;
const { Dragger } = Upload;
const MAX_FILE_SIZE_BYTES = 2 * 1024 * 1024;
const MAX_IMAGE_COUNT = 10;

export default function AddComplaintForm() {
  const router = useRouter();
  const { t } = useLanguage();
  const [categories, setCategories] = useState<CategoryWithSubcategories[]>([]);
  const [localities, setLocalities] = useState<LocalityWithWard[]>([]);
  const [sublocalities, setSublocalities] = useState<SubLocalityWithLocality[]>(
    [],
  );
  const [loadingCategories, setLoadingCategories] = useState(true);
  const [loadingLocalities, setLoadingLocalities] = useState(true);
  const [loadingSublocalities, setLoadingSublocalities] = useState(true);
  const [mediaFiles, setMediaFiles] = useState<UploadFile[]>([]);
  const [previewImage, setPreviewImage] = useState<{
    name: string;
    url: string;
  } | null>(null);

  const methods = useForm<complaintValidationForm>({
    defaultValues: {
      categoryId: "0",
      subcategoryId: "0",
      description: "",
      address: "",
      localityId: "0",
      sublocalityId: "0",
      lat: "",
      lng: "",
    },
    resolver: valibotResolver(
      complaintValidationSchema,
    ) as Resolver<complaintValidationForm>,
  });

  const { handleSubmit, setValue, reset } = methods;

  const selectedCategoryIdRaw = useWatch({
    control: methods.control,
    name: "categoryId",
  });
  const selectedSubcategoryIdRaw = useWatch({
    control: methods.control,
    name: "subcategoryId",
  });
  const selectedLocalityIdRaw = useWatch({
    control: methods.control,
    name: "localityId",
  });

  const selectedCategoryId: string = String(selectedCategoryIdRaw || "0");
  const selectedSubcategoryId: string = String(selectedSubcategoryIdRaw || "0");
  const selectedLocalityId: string = String(selectedLocalityIdRaw || "0");
  const [submitting, setSubmitting] = useState(false);
  const [alert, setAlert] = useState<{
    type: "error" | "success";
    text: string;
  } | null>(null);

  const uploadProps: UploadProps = {
    accept: "image/*",
    multiple: true,
    fileList: mediaFiles,
    disabled: submitting,
    showUploadList: {
      showPreviewIcon: true,
    },
    onPreview: (file) => {
      if (!file.originFileObj) {
        return;
      }

      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === "string") {
          setPreviewImage({ name: file.name, url: reader.result });
        }
      };
      reader.readAsDataURL(file.originFileObj);
    },
    beforeUpload: (file) => {
      if (!file.type.startsWith("image/")) {
        setAlert({ type: "error", text: "Only image files are allowed." });
        return Upload.LIST_IGNORE;
      }

      if (file.size > MAX_FILE_SIZE_BYTES) {
        setAlert({
          type: "error",
          text: "Each image must be 2 MB or smaller.",
        });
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

    return addComplaintMediaAction(formData);
  }

  // Load categories and localities on mount
  useEffect(() => {
    let disposed = false;

    async function loadData() {
      setLoadingCategories(true);
      setLoadingLocalities(true);
      try {
        const [categoriesResult, localitiesResult] = await Promise.all([
          getCategoriesWithSubcategoriesAction(),
          getLocalitiesAction(),
        ]);

        if (!disposed) {
          if (categoriesResult.ok) {
            const categoryRows = Array.isArray(categoriesResult.categories)
              ? categoriesResult.categories
              : [];
            setCategories(categoryRows);

            // Set default category and subcategory
            if (categoryRows.length > 0) {
              const firstCategory = categoryRows[0];
              setValue("categoryId", String(firstCategory.id));
              if (firstCategory.subcategories.length > 0) {
                setValue(
                  "subcategoryId",
                  String(firstCategory.subcategories[0].id),
                );
              } else {
                setValue("subcategoryId", "0");
              }
            } else {
              setValue("categoryId", "0");
              setValue("subcategoryId", "0");
            }
          }

          if (localitiesResult.ok) {
            const localityRows = Array.isArray(localitiesResult.localities)
              ? localitiesResult.localities
              : [];
            setLocalities(localityRows);

            // Set default locality
            if (localityRows.length > 0) {
              setValue("localityId", String(localityRows[0].id));
            } else {
              setValue("localityId", "0");
            }
          }
        }
      } catch {
        if (!disposed) {
          setCategories([]);
          setLocalities([]);
          setValue("categoryId", "0");
          setValue("subcategoryId", "0");
          setValue("localityId", "0");
        }
      } finally {
        if (!disposed) {
          setLoadingCategories(false);
          setLoadingLocalities(false);
        }
      }
    }

    void loadData();

    return () => {
      disposed = true;
    };
  }, [setValue]);

  // Load sublocalities when locality is selected
  useEffect(() => {
    let disposed = false;

    async function loadSublocalities() {
      const localityId = Number(selectedLocalityId);
      if (localityId === 0) {
        if (!disposed) {
          setSublocalities([]);
          setValue("sublocalityId", "0");
          setLoadingSublocalities(false);
        }
        return;
      }

      setLoadingSublocalities(true);
      try {
        const result = await getSublocalitieslAction(localityId);

        if (!disposed) {
          if (result.ok) {
            const sublocalityRows = Array.isArray(result.sublocalities)
              ? result.sublocalities
              : [];
            setSublocalities(sublocalityRows);

            // Set default sublocality for the selected locality
            if (sublocalityRows.length > 0) {
              setValue("sublocalityId", String(sublocalityRows[0].id));
            } else {
              setValue("sublocalityId", "0");
            }
          }
        }
      } catch {
        if (!disposed) {
          setSublocalities([]);
          setValue("sublocalityId", "0");
        }
      } finally {
        if (!disposed) {
          setLoadingSublocalities(false);
        }
      }
    }

    void loadSublocalities();

    return () => {
      disposed = true;
    };
  }, [selectedLocalityId, setValue]);

  // Find the selected category object
  const selectedCategoryObj: CategoryWithSubcategories | undefined =
    categories.find((cat) => cat.id === Number(selectedCategoryId));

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

  const localityOptions: OptionValue[] = localities.map((locality) => ({
    value: String(locality.id),
    label: locality.name,
  }));

  const sublocalityOptions: OptionValue[] = sublocalities.map(
    (sublocality) => ({
      value: String(sublocality.id),
      label: sublocality.name,
    }),
  );
  const hasRequiredReferenceData =
    categories.length > 0 && localities.length > 0;

  useEffect(() => {
    if (!selectedCategoryObj) return;

    const allowedSubcategoryIds = selectedCategoryObj.subcategories.map(
      (s: { id: number; name: string }) => String(s.id),
    );
    const currentSubcategoryId = String(selectedSubcategoryId || "0");
    if (!allowedSubcategoryIds.includes(currentSubcategoryId)) {
      setValue("subcategoryId", allowedSubcategoryIds[0] ?? "0", {
        shouldValidate: true,
      });
    }
  }, [
    selectedCategoryId,
    selectedSubcategoryId,
    selectedCategoryObj,
    setValue,
  ]);

  function pickLocation() {
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      setAlert({ type: "error", text: t("newComplaint.error.geoUnsupported") });
      return;
    }

    setAlert(null);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setValue("lat", position.coords.latitude.toFixed(6), {
          shouldValidate: true,
          shouldDirty: true,
        });
        setValue("lng", position.coords.longitude.toFixed(6), {
          shouldValidate: true,
          shouldDirty: true,
        });
      },
      () => {
        setAlert({ type: "error", text: t("newComplaint.error.geoDetect") });
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
      },
    );
  }

  async function onSubmit(values: complaintValidationForm) {
    setSubmitting(true);
    setAlert(null);
    try {
      const result = await addComplaintAction({
        categoryId: Number(values.categoryId),
        subcategoryId: Number(values.subcategoryId),
        description: values.description,
        address: values.address,
        sublocalityId: Number(values.sublocalityId),
        lat: values.lat,
        lng: values.lng,
        affectedCitizensCount: 1,
      });

      if (!result.ok) {
        setAlert({
          type: "error",
          text: result.error ?? t("newComplaint.error.submit"),
        });
        return;
      }

      if (result.complaintId && mediaFiles.length > 0) {
        const uploadResult = await uploadComplaintMedia(result.complaintId);

        if (!uploadResult.ok) {
          setAlert({
            type: "error",
            text: `Complaint #${result.complaintId} submitted, but image upload failed. ${uploadResult.error ?? "Please try again."}`,
          });
          return;
        }
      }

      setAlert({
        type: "success",
        text:
          `${t("newComplaint.success.prefix")} #${result.complaintId} ${t("newComplaint.success.suffix")}` +
          (result.clusterId
            ? ` Cluster: ${result.clusterId} (${result.clusterComplaintCount ?? 1} complaints)`
            : ""),
      });

      // Reset form with first category, locality and subcategory
      const firstCategory = categories[0];
      const firstLocality = localities[0];
      reset({
        categoryId: String(firstCategory?.id ?? 0),
        subcategoryId: String(firstCategory?.subcategories[0]?.id ?? 0),
        description: "",
        address: "",
        localityId: String(firstLocality?.id ?? 0),
        sublocalityId: "0",
        lat: "",
        lng: "",
      });
      setMediaFiles([]);
      router.push(`/user/complaint/${result.complaintId}`);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="mx-auto max-w-180">
      <div className="rounded-t-md bg-[linear-gradient(135deg,#12294a_0%,#1a3c6e_100%)] px-7 py-6">
        <Title
          level={4}
          className="m-0 text-white! tracking-[0.02em]"
        >
          {t("newComplaint.title")}
        </Title>
        <Text className="mt-1 block text-xs text-white/65!">
          {t("newComplaint.subtitle")}{" "}
          <Text className="text-[#FF9933]!">*</Text>
        </Text>
      </div>

      <Card
        className="rounded-b-md border-t-0 shadow-[0_8px_32px_rgba(0,0,0,0.10)]"
      >
        {loadingCategories || loadingLocalities || loadingSublocalities ? (
          <div className="flex justify-center py-10">
            <Spin size="large" description="Loading data..." />
          </div>
        ) : !hasRequiredReferenceData ? (
          <Empty description="No complaint categories or localities available" />
        ) : (
          <>
            {alert && (
              <Alert
                type={alert.type}
                title={alert.text}
                showIcon
                closable
                className="mb-6"
                onClose={() => setAlert(null)}
              />
            )}

            {selectedCategoryObj &&
              selectedCategoryObj.subcategories.length === 0 && (
                <Alert
                  type="info"
                  showIcon
                  className="mb-6"
                  title="No subcategories available for the selected category"
                />
              )}

            {Number(selectedLocalityId) > 0 &&
              sublocalities.length === 0 && (
                <Alert
                  type="info"
                  showIcon
                  className="mb-6"
                  title="No sublocalities available for the selected locality"
                />
              )}

            <FormProvider {...methods}>
              <form onSubmit={handleSubmit(onSubmit, onFormError)}>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <CustomMultiSelect<complaintValidationForm>
                      name="categoryId"
                      title={t("newComplaint.category")}
                      placeholder={t("newComplaint.validation.category")}
                      required
                      options={categoryOptions}
                    />
                  </div>

                  <div>
                    <CustomMultiSelect<complaintValidationForm>
                      name="subcategoryId"
                      title={t("newComplaint.subcategory")}
                      placeholder={t("newComplaint.validation.subcategory")}
                      required
                      options={subcategoryOptions}
                    />
                  </div>
                </div>

                <div className="mb-3 mt-4">
                  <CustomTextAreaInput<complaintValidationForm>
                    name="description"
                    title={t("newComplaint.description")}
                    placeholder={t("newComplaint.descriptionPlaceholder")}
                    required
                    maxlength={1000}
                  />
                </div>

                <div className="mb-3">
                  <CustomTextAreaInput<complaintValidationForm>
                    name="address"
                    title="Address"
                    placeholder="Enter complete address (e.g., House No. 123, Street Name, Area, City)"
                    required
                    maxlength={500}
                  />
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <CustomMultiSelect<complaintValidationForm>
                      name="localityId"
                      title="Locality"
                      placeholder="Select a locality"
                      required
                      options={localityOptions}
                    />
                  </div>

                  <div>
                    <CustomMultiSelect<complaintValidationForm>
                      name="sublocalityId"
                      title="Sublocality"
                      placeholder="Select a sublocality"
                      required
                      options={sublocalityOptions}
                    />
                  </div>
                </div>

                <Divider
                  plain
                  className="mb-4! mt-1! text-[13px] text-[#888]"
                >
                  Complaint Images
                </Divider>

                <div className="mb-4">
                  <Dragger
                    {...uploadProps}
                    listType="picture"
                    maxCount={MAX_IMAGE_COUNT}
                  >
                    <p className="ant-upload-drag-icon">
                      <InboxOutlined className="text-[#1a3c6e]" />
                    </p>
                    <p className="ant-upload-text">
                      Click or drag images to this area to upload
                    </p>
                    <p className="ant-upload-hint">
                      Supports multiple images. Each image must be 2 MB or
                      smaller.
                    </p>
                  </Dragger>
                  <Text className="mt-1.5 block text-xs text-[#666]!">
                    {mediaFiles.length}/{MAX_IMAGE_COUNT} selected
                  </Text>
                </div>

                <Divider
                  plain
                  className="mb-4! mt-1! text-[13px] text-[#888]"
                >
                  {t("newComplaint.gps")}
                </Divider>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                  <div>
                    <CustomTextInput<complaintValidationForm>
                      name="lat"
                      title={t("newComplaint.latitude")}
                      placeholder="e.g. 28.6139"
                      required
                      numdes
                    />
                  </div>
                  <div>
                    <CustomTextInput<complaintValidationForm>
                      name="lng"
                      title={t("newComplaint.longitude")}
                      placeholder="e.g. 77.2090"
                      required
                      numdes
                    />
                  </div>
                  <div className="pt-5">
                    <Button
                      block
                      size="medium"
                      icon={<span>📍</span>}
                      onClick={pickLocation}
                      className="border-[#1a3c6e]! text-[#1a3c6e]! font-semibold"
                    >
                      {t("newComplaint.autoDetect")}
                    </Button>
                  </div>
                </div>

                <div className="mt-2">
                  <Button
                    type="primary"
                    size="large"
                    block
                    htmlType="submit"
                    loading={submitting}
                    className="h-11.5! border-[#1a3c6e]! bg-[#1a3c6e]! text-[15px] font-bold"
                  >
                    {t("newComplaint.submit")}
                  </Button>
                </div>
              </form>
            </FormProvider>
          </>
        )}
      </Card>

      <Modal
        open={Boolean(previewImage)}
        title={previewImage?.name}
        footer={null}
        centered
        onCancel={() => setPreviewImage(null)}
      >
        {previewImage && (
          <Image
            src={previewImage.url}
            alt={previewImage.name}
            preview={false}
            className="w-full object-contain"
          />
        )}
      </Modal>
    </div>
  );
}
