import prisma from "./lib/prisma";
import { hashPassword } from "./lib/auth/password";

const DEFAULT_PASSWORD = "Admin@123";

const STAFF_ROLES = [
  "SYSTEM",
  "ADMIN",
  "MLA_SECRETARY",
  "MLA_PA",
  "CAMP_HEAD",
  "OFFICER",
  "CAMP_DEO",
  "CAMP_FIELD_OFFICER",
  "MLA",
];

async function seedStaffPasswords() {
  try {
    console.log("Starting staff password seed...");
    
    const hashedPassword = await hashPassword(DEFAULT_PASSWORD);
    
    // Update all staff users with default password
    const result = await prisma.user.updateMany({
      where: {
        role: {
          in: STAFF_ROLES as any[],
        },
        password: null,
      },
      data: {
        password: hashedPassword,
      },
    });

    console.log(
      `✓ Updated ${result.count} staff users with default password (Admin@123)`
    );
    console.log(
      "Note: Staff users should change their password on first login."
    );
  } catch (error) {
    console.error("Error seeding staff passwords:", error);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
}

seedStaffPasswords();
