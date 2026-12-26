"use server";

import prisma from "@/lib/prisma";
import { attachComplaintToCluster } from "@/lib/complaintCluster";
import { getComplaintPriority } from "@/lib/complaintPriority";
import { sendComplaintCreatedSms } from "@/lib/sms";
import {
  requireCampUser,
  validateCitizenInput,
  validateComplaintInput,
} from "./_shared";
import { CampCreateComplaintInput, CreateCampComplaintResult } from "./types";

export async function createCampComplaintAction(
  payload: CampCreateComplaintInput,
): Promise<CreateCampComplaintResult> {
  const auth = await requireCampUser();
  if (!auth.ok) {
    return auth;
  }

  const citizenError = validateCitizenInput(payload.citizen);
  if (citizenError) {
    return { ok: false, error: citizenError };
  }

  const complaintError = await validateComplaintInput(payload.complaint);
  if (complaintError) {
    return { ok: false, error: complaintError };
  }

  const citizenMobile = payload.citizen.mobile.trim();
  const citizenName = payload.citizen.name.trim();
  const citizenAddress = payload.citizen.address.trim();
  const citizenAadhaar = payload.citizen.aadhaar?.trim() || null;
  const citizenVoterId = payload.citizen.voterId.trim();

  const categoryId = Number(payload.complaint.categoryId);
  const subcategoryId = Number(payload.complaint.subcategoryId);
  const description = payload.complaint.description.trim();
  const complaintAddress = payload.complaint.complaintAddress.trim() || null;
  const affectedCitizensCount = Number(payload.complaint.affectedCitizensCount);
  const priority = getComplaintPriority(affectedCitizensCount);
  const sublocalityId = payload.complaint.sublocalityId
    ? Number(payload.complaint.sublocalityId)
    : null;
  const lat = Number(payload.complaint.lat);
  const lng = Number(payload.complaint.lng);

  try {
    const result = await prisma.$transaction(async (tx) => {
      const existingUser = await tx.user.findUnique({
        where: { mobile: citizenMobile },
        select: {
          id: true,
          role: true,
          name: true,
          address: true,
          aadhaar: true,
          voterId: true,
        },
      });

      if (existingUser && existingUser.role !== "CITIZEN") {
        throw new Error(
          "This mobile number belongs to a staff account and cannot be used for citizen complaint creation.",
        );
      }

      const citizen = existingUser
        ? await tx.user.update({
            where: { id: existingUser.id },
            data: {
              name: citizenName || existingUser.name,
              address: citizenAddress || existingUser.address,
              aadhaar: citizenAadhaar ?? existingUser.aadhaar,
              voterId: citizenVoterId || existingUser.voterId,
            },
            select: { id: true },
          })
        : await tx.user.create({
            data: {
              mobile: citizenMobile,
              role: "CITIZEN",
              name: citizenName || null,
              address: citizenAddress || null,
              aadhaar: citizenAadhaar,
              voterId: citizenVoterId || null,
            },
            select: { id: true },
          });

      // Fetch category and subcategory names for cluster attachment
      const category = await tx.category.findUnique({
        where: { id: categoryId },
        select: { name: true },
      });

      if (!category) {
        throw new Error("Category not found");
      }

      const subcategory = await tx.subcategory.findUnique({
        where: { id: subcategoryId },
        select: { name: true },
      });

      if (!subcategory) {
        throw new Error("Subcategory not found");
      }

      // Validate sublocality exists if provided
      let sublocalityRecord: { id: number; name: string } | null = null;
      if (sublocalityId) {
        sublocalityRecord = await tx.sublocality.findUnique({
          where: { id: sublocalityId },
          select: { id: true, name: true },
        });

        if (!sublocalityRecord) {
          throw new Error("Selected sublocality not found");
        }
      }

      const complaint = await tx.complaint.create({
        data: {
          userId: citizen.id,
          createdByUserId: auth.user.id,
          categoryId,
          subcategoryId,
          description,
          address: complaintAddress,
          affectedCitizensCount,
          priority,
          sublocalityId,
          lat,
          lng,
        },
        select: { id: true },
      });

      const clusterId = await attachComplaintToCluster(tx, {
        complaintId: complaint.id,
        categoryId,
        categoryName: category.name,
        subcategoryId,
        subcategoryName: subcategory.name,
        area: sublocalityRecord?.name || null,
        lat,
        lng,
        status: "PENDING",
      });

      const clusterComplaintCount = clusterId
        ? await tx.complaint_cluster.count({
            where: { clusterId },
          })
        : 0;

      return {
        complaintId: complaint.id,
        userId: citizen.id,
        createdNewUser: !existingUser,
        clusterId: clusterId ?? "",
        clusterComplaintCount,
        subcategoryName: subcategory.name,
      };
    });

    const complaintReference = `COMP-${String(result.complaintId).padStart(6, "0")}`;
    const message = `We've received your request regarding ${result.subcategoryName}. Your reference ID is ${complaintReference}. You can track its progress here: https://sevamesirsa.com/ - Seva Me Sirsa.`;
    const smsResult = await sendComplaintCreatedSms(
      citizenMobile,
      result.subcategoryName,
      complaintReference,
    );

    await prisma.sms_log.create({
      data: {
        mobile: citizenMobile,
        message,
        messageId: smsResult.messageId,
        status: smsResult.ok ? "SENT" : "FAILED",
        errorMsg: smsResult.error,
        type: "COMPLAINT_CREATED",
        metadata: JSON.stringify({
          complaintId: result.complaintId,
          complaintReference,
          createdBy: auth.user.id,
        }),
      },
    });

    return {
      ok: true,
      complaintId: result.complaintId,
      userId: result.userId,
      createdNewUser: result.createdNewUser,
      clusterId: result.clusterId,
      clusterComplaintCount: result.clusterComplaintCount,
    };
  } catch (error) {
    if (error instanceof Error) {
      return { ok: false, error: error.message };
    }

    return {
      ok: false,
      error: "Could not submit complaint. Please try again.",
    };
  }
}
