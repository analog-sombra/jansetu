"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Card, Typography, Steps, Alert, Tabs } from "antd";
import { useLanguage } from "@/components/provider/language_provider";
import { FormProvider, Resolver, useForm } from "react-hook-form";
import {
  loginValidationForm,
  loginValidationSchema,
} from "@/schema/loginValidationSchema";
import { valibotResolver } from "@hookform/resolvers/valibot";
import { onFormError } from "@/utils/method";
import { CustomTextInput } from "@/components/inputfields/textinput";
import {
  sendOtpAction,
  verifyOtpAction,
  loginWithPasswordAction,
} from "@/actions/auth";

const { Title, Text } = Typography;

interface PasswordLoginForm {
  mobile: string;
  password: string;
}

export default function LoginForm() {
  const router = useRouter();
  const { t } = useLanguage();

  const [otpSent, setOtpSent] = useState(false);
  const [sentOtp, setSentOtp] = useState("");
  const [alert, setAlert] = useState<{
    type: "error" | "success" | "info";
    text: string;
  } | null>(null);
  const [loading, setLoading] = useState(false);
  const [loginMode, setLoginMode] = useState<"otp" | "password">("otp");

  // OTP form
  const methods = useForm<loginValidationForm>({
    defaultValues: { mobile: "", otp: "" },
    resolver: valibotResolver(
      loginValidationSchema,
    ) as Resolver<loginValidationForm>,
  });

  // Password form
  const passwordMethods = useForm<PasswordLoginForm>({
    defaultValues: { mobile: "", password: "" },
  });

  const { handleSubmit, setValue, getValues } = methods;
  const { handleSubmit: handlePasswordSubmit } = passwordMethods;

  const onSubmit = async (data: loginValidationForm) => {
    if (!otpSent) {
      await sendOtp(data.mobile);
    } else {
      if (!/^\d{6}$/.test(data.otp)) {
        setAlert({ type: "error", text: t("login.validation.otpInvalid") });
        return;
      }
      await verifyOtp(data);
    }
  };

  const onPasswordSubmit = async (data: PasswordLoginForm) => {
    await loginWithPassword(data);
  };

  async function sendOtp(mobile: string) {
    setLoading(true);
    setAlert(null);
    const result = await sendOtpAction(mobile);
    setLoading(false);
    if (!result.ok) {
      setAlert({
        type: "error",
        text: result.error ?? t("login.error.sendOtp"),
      });
      return;
    }
    setOtpSent(true);
    setSentOtp(result.otp ?? "");
    setAlert({ type: "success", text: t("login.success.otpSent") });
  }

  async function verifyOtp(data: { mobile: string; otp: string }) {
    setLoading(true);
    setAlert(null);
    const result = await verifyOtpAction(data.mobile, data.otp);
    setLoading(false);
    if (!result.ok) {
      setAlert({
        type: "error",
        text: result.error ?? t("login.error.verifyOtp"),
      });
      return;
    }

    redirectToAppropriateRoute(result.role, result.firstLoginComplete);
  }

  async function loginWithPassword(data: PasswordLoginForm) {
    setLoading(true);
    setAlert(null);
    const result = await loginWithPasswordAction(data.mobile, data.password);
    setLoading(false);
    if (!result.ok) {
      setAlert({
        type: "error",
        text: result.error ?? t("login.error.invalidCredentials"),
      });
      return;
    }

    redirectToAppropriateRoute(result.role, result.firstLoginComplete);
  }

  function redirectToAppropriateRoute(
    role?: string,
    firstLoginComplete?: boolean,
  ) {
    if (role === "CAMP_DEO" || role === "CAMP_FIELD_OFFICER") {
      router.push("/camp");
      return;
    }

    if (
      role === "ADMIN" ||
      role === "MLA_SECRETARY" ||
      role === "CAMP_HEAD" ||
      role === "SYSTEM" ||
      role === "MLA_PA"
    ) {
      router.push("/admin");
      return;
    }

    if (role === "MLA") {
      router.push("/mla");
      return;
    }

    if (!firstLoginComplete) {
      router.push("/user/register");
      return;
    }
    router.push("/user");
  }

  const tabItems = [
    {
      key: "otp",
      label: t("login.tab.otp") || "Login with OTP",
      children: (
        <div>
          <Steps
            current={otpSent ? 1 : 0}
            size="small"
            className="mb-6"
            items={[
              {
                title: t("login.step.mobile"),
                styles: {
                  title: {
                    fontSize: "13px",
                  },
                },
              },
              {
                title: t("login.step.otp"),
                styles: {
                  title: {
                    fontSize: "13px",
                  },
                },
              },
              {
                title: t("login.step.access"),
                styles: {
                  title: {
                    fontSize: "13px",
                  },
                },
              },
            ]}
          />
          <div className="h-4"></div>

          {sentOtp && (
            <Alert
              type="info"
              title={
                <span>
                  {t("login.devOtp")}:{" "}
                  <strong className="font-mono text-[20px] tracking-[0.375rem] text-[#1a3c6e]">
                    {sentOtp}
                  </strong>
                </span>
              }
              className="mb-4"
            />
          )}
          <div className="h-4"></div>

          <FormProvider {...methods}>
            <form onSubmit={handleSubmit(onSubmit, onFormError)}>
              <div className="mb-3">
                <CustomTextInput<loginValidationForm>
                  name="mobile"
                  title={t("login.mobileLabel")}
                  placeholder={t("login.mobilePlaceholder")}
                  required
                  onlynumber
                  maxlength={10}
                  disable={otpSent}
                  // extratax="+91"
                />
              </div>

              {otpSent && (
                <div className="mb-3">
                  <CustomTextInput<loginValidationForm>
                    name="otp"
                    title={t("login.otpLabel")}
                    placeholder={t("login.otpPlaceholder")}
                    required
                    onlynumber
                    maxlength={6}
                  />
                </div>
              )}
              <div className="flex flex-row items-center justify-start gap-4">
                <button
                  type="submit"
                  disabled={loading}
                  className="rounded bg-[#1a3c6e] px-3 py-3 text-white transition hover:bg-[#16335d] disabled:cursor-not-allowed disabled:opacity-70 cursor-pointer"
                >
                  {otpSent ? t("login.verifyButton") : t("login.sendButton")}
                </button>

                {otpSent && (
                  <button
                    type="button"
                    onClick={() => {
                      setOtpSent(false);
                      setAlert(null);
                      setSentOtp("");
                      setValue("otp", "");
                      setValue("mobile", getValues("mobile"));
                    }}
                    className="mt-2 cursor-pointer border-none bg-transparent text-[#1a3c6e]"
                  >
                    {t("login.changeMobile")}
                  </button>
                )}
              </div>
            </form>
          </FormProvider>
        </div>
      ),
    },
    {
      key: "password",
      label: t("login.tab.password") || "Login with Password",
      children: (
        <div>
          {alert && (
            <Alert
              type={alert.type}
              title={alert.text}
              showIcon
              closable
              className="mb-4"
              onClose={() => setAlert(null)}
            />
          )}
          <div className="h-4"></div>

          <form onSubmit={handlePasswordSubmit(onPasswordSubmit)}>
            <div className="mb-3">
              <label className="mb-2 block text-sm font-medium">
                {t("login.mobileLabel")}
                <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                placeholder={t("login.mobilePlaceholder")}
                maxLength={10}
                inputMode="numeric"
                {...passwordMethods.register("mobile", {
                  required: "Mobile number is required",
                  pattern: {
                    value: /^\d{10}$/,
                    message: "Please enter a valid 10-digit mobile number",
                  },
                })}
                className="w-full rounded border border-gray-300 px-3 py-2 focus:border-[#1a3c6e] focus:outline-none"
              />
              {passwordMethods.formState.errors.mobile && (
                <span className="mt-1 text-xs text-red-500">
                  {passwordMethods.formState.errors.mobile.message}
                </span>
              )}
            </div>

            <div className="mb-4">
              <label className="mb-2 block text-sm font-medium">
                {t("login.passwordLabel") || "Password"}
                <span className="text-red-500">*</span>
              </label>
              <input
                type="password"
                placeholder={
                  t("login.passwordPlaceholder") || "Enter your password"
                }
                {...passwordMethods.register("password", {
                  required: "Password is required",
                  minLength: {
                    value: 6,
                    message: "Password must be at least 6 characters",
                  },
                })}
                className="w-full rounded border border-gray-300 px-3 py-2 focus:border-[#1a3c6e] focus:outline-none"
              />
              {passwordMethods.formState.errors.password && (
                <span className="mt-1 text-xs text-red-500">
                  {passwordMethods.formState.errors.password.message}
                </span>
              )}
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full rounded bg-[#1a3c6e] px-3 py-3 text-white transition hover:bg-[#16335d] disabled:cursor-not-allowed disabled:opacity-70"
            >
              {loading
                ? t("login.loggingIn") || "Logging in..."
                : t("login.loginButton") || "Login"}
            </button>
          </form>
        </div>
      ),
    },
  ];

  return (
    <div className="flex min-h-[76vh] items-center justify-center p-4">
      <div className="w-full max-w-115">
        <div className="rounded-t-md bg-linear-to-br from-[#12294a] to-[#1a3c6e] px-7 pt-7 pb-6 text-center">
          <div className="mx-auto mb-3.5 flex h-14 w-14 items-center justify-center rounded-full border-2 border-white/25 bg-white/10 text-[26px]">
            ⚖️
          </div>
          <Title level={3} className="m-0! text-white! tracking-[0.03em]">
            {t("adminlogin.title")}
          </Title>
          <Text className="mt-1 block text-xs text-white/65!">
            {t("login.subtitle")}
          </Text>
        </div>

        <Card className="rounded-b-md border-t-0! shadow-[0_8px_32px_rgba(0,0,0,0.12)]">
          {alert && (
            <Alert
              type={alert.type}
              title={alert.text}
              showIcon
              closable
              className="mb-4"
              onClose={() => setAlert(null)}
            />
          )}
          <Tabs
            items={tabItems}
            onChange={(key) => setLoginMode(key as "otp" | "password")}
          />
        </Card>
      </div>
    </div>
  );
}
