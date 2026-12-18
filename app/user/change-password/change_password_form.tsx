"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Card, Typography, Alert } from "antd";
import { useLanguage } from "@/components/provider/language_provider";
import { changePasswordAction } from "@/actions/auth";

const { Title, Text } = Typography;

export default function ChangePasswordForm() {
  const router = useRouter();
  const { t } = useLanguage();

  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [alert, setAlert] = useState<{
    type: "error" | "success" | "info";
    text: string;
  } | null>(null);
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const validateForm = (): boolean => {
    if (!newPassword) {
      setAlert({
        type: "error",
        text: t("password.validation.newRequired") || "Please enter new password",
      });
      return false;
    }

    if (!confirmPassword) {
      setAlert({
        type: "error",
        text: t("password.validation.confirmRequired") || "Please confirm new password",
      });
      return false;
    }

    if (newPassword.length < 6) {
      setAlert({
        type: "error",
        text: t("password.validation.minLength") || "Password must be at least 6 characters",
      });
      return false;
    }

    if (newPassword !== confirmPassword) {
      setAlert({
        type: "error",
        text: t("password.validation.mismatch") || "Passwords do not match",
      });
      return false;
    }

    return true;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAlert(null);

    if (!validateForm()) {
      return;
    }

    setLoading(true);
    const result = await changePasswordAction(
      newPassword,
      confirmPassword
    );
    setLoading(false);

    if (!result.ok) {
      setAlert({
        type: "error",
        text: result.error || t("password.error.changeFailed") || "Failed to change password",
      });
      return;
    }

    setAlert({
      type: "success",
      text: t("password.success.changeSuccess") || "Password changed successfully!",
    });

    // Clear form
    setNewPassword("");
    setConfirmPassword("");

    // Redirect after 2 seconds
    setTimeout(() => {
      router.push("/user/profile");
    }, 2000);
  };

  return (
    <div className="flex min-h-screen items-center justify-center p-4">
      <div className="w-full max-w-md">
        <div className="rounded-t-md bg-linear-to-br from-[#12294a] to-[#1a3c6e] px-7 pt-7 pb-6 text-center">
          <div className="mx-auto mb-3.5 flex h-12 w-12 items-center justify-center rounded-full border-2 border-white/25 bg-white/10 text-[20px]">
            🔐
          </div>
          <Title level={3} className="m-0! text-white! tracking-[0.03em]">
            {t("password.title") || "Change Password"}
          </Title>
          <Text className="mt-1 block text-xs text-white/65!">
            {t("password.subtitle") || "Update your account password"}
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

          <form onSubmit={handleSubmit} className="space-y-4">
            {/* New Password */}
            <div>
              <label className="mb-2 block text-sm font-medium">
                {t("password.newLabel") || "New Password"}
                <span className="text-red-500">*</span>
              </label>
              <input
                type={showPassword ? "text" : "password"}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder={t("password.newPlaceholder") || "Enter new password"}
                className="w-full rounded border border-gray-300 px-3 py-2 focus:border-[#1a3c6e] focus:outline-none"
              />
              <div className="mt-2 text-xs text-gray-600">
                {t("password.hint") || "Password must be at least 6 characters"}
              </div>
            </div>

            {/* Confirm Password */}
            <div>
              <label className="mb-2 block text-sm font-medium">
                {t("password.confirmLabel") || "Confirm Password"}
                <span className="text-red-500">*</span>
              </label>
              <input
                type={showPassword ? "text" : "password"}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder={t("password.confirmPlaceholder") || "Confirm new password"}
                className="w-full rounded border border-gray-300 px-3 py-2 focus:border-[#1a3c6e] focus:outline-none"
              />
            </div>

            {/* Show Password Checkbox */}
            <div className="flex items-center gap-2">
              <input
                type="checkbox"
                id="showPassword"
                checked={showPassword}
                onChange={(e) => setShowPassword(e.target.checked)}
                className="rounded border-gray-300"
              />
              <label htmlFor="showPassword" className="cursor-pointer text-sm">
                {t("password.showPassword") || "Show password"}
              </label>
            </div>

            {/* Buttons */}
            <div className="flex gap-3 pt-4">
              <button
                type="submit"
                disabled={loading}
                className="flex-1 rounded bg-[#1a3c6e] px-4 py-2 text-white transition hover:bg-[#16335d] disabled:cursor-not-allowed disabled:opacity-70"
              >
                {loading ? t("password.updating") || "Updating..." : t("password.changeButton") || "Change Password"}
              </button>
              <button
                type="button"
                onClick={() => router.push("/user/profile")}
                className="flex-1 rounded border border-[#1a3c6e] px-4 py-2 text-[#1a3c6e] transition hover:bg-gray-50"
              >
                {t("password.cancelButton") || "Cancel"}
              </button>
            </div>
          </form>
        </Card>
      </div>
    </div>
  );
}
