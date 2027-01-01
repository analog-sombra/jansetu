import { redirect } from "next/navigation";
import { getAuthenticatedUser } from "@/lib/auth/session";
import CampVoiceComplaintForm from "./camp_voice_complaint_form";

export default async function CampVoiceComplaintPage() {
  const user = await getAuthenticatedUser();

  if (!user) {
    redirect("/login");
  }

  if (user.role !== "CAMP_DEO" && user.role !== "CAMP_FIELD_OFFICER") {
    redirect("/user");
  }

  return <CampVoiceComplaintForm />;
}
