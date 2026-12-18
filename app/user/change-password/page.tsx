import { redirect } from "next/navigation";
import { getAuthenticatedUser } from "@/lib/auth/session";
import ChangePasswordForm from "./change_password_form";

export default async function ChangePasswordPage() {
  const user = await getAuthenticatedUser();

  if (!user) {
    redirect("/login");
  }

  return <ChangePasswordForm />;
}
