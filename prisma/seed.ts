import "dotenv/config";
import { prisma } from "../src/lib/prisma";
import { auth } from "../src/lib/auth";
import { USER_ROLES } from "../src/lib/domain/constants";

const DEFAULT_CATEGORIES = [
  { name: "Thể thao", slug: "the-thao" },
  { name: "Học tập", slug: "hoc-tap" },
  { name: "Ăn uống", slug: "an-uong" },
  { name: "Giải trí", slug: "giai-tri" },
  { name: "Đi lại", slug: "di-lai" },
];

const DEFAULT_SCHOOL_DOMAINS = [
  { domain: "hcmut.edu.vn", schoolName: "Đại học Bách Khoa TP.HCM" },
  { domain: "uit.edu.vn", schoolName: "Đại học Công nghệ Thông tin TP.HCM" },
  { domain: "hcmus.edu.vn", schoolName: "Đại học Khoa học Tự nhiên TP.HCM" },
  { domain: "ueh.edu.vn", schoolName: "Đại học Kinh tế TP.HCM" },
  { domain: "fpt.edu.vn", schoolName: "Đại học FPT" },
  { domain: "keone.edu.vn", schoolName: "KèoNè Demo University" },
];

async function seedCategories() {
  for (const cat of DEFAULT_CATEGORIES) {
    await prisma.category.upsert({
      where: { slug: cat.slug },
      update: { name: cat.name, isActive: true },
      create: { name: cat.name, slug: cat.slug, isActive: true },
    });
  }
}

async function seedSchoolDomains() {
  for (const school of DEFAULT_SCHOOL_DOMAINS) {
    await prisma.schoolDomain.upsert({
      where: { domain: school.domain },
      update: { schoolName: school.schoolName, isActive: true },
      create: {
        domain: school.domain,
        schoolName: school.schoolName,
        isActive: true,
      },
    });
  }
}

async function seedAdmin() {
  const adminEmail = process.env.ADMIN_EMAIL?.toLowerCase().trim();
  const adminPassword = process.env.ADMIN_PASSWORD;
  const adminName = process.env.ADMIN_NAME?.trim() || "Quản trị viên KèoNè";

  if (!adminEmail || !adminPassword) {
    throw new Error(
      "ADMIN_EMAIL and ADMIN_PASSWORD must be set in environment variables to bootstrap admin."
    );
  }

  const ctx = await auth.$context;
  const hashedPassword = await ctx.password.hash(adminPassword);
  const adminUser = await prisma.user.upsert({
    where: { email: adminEmail },
    update: {
      name: adminName,
      role: USER_ROLES.ADMIN,
      emailVerified: true,
      isLocked: false,
      lockedAt: null,
      lockReason: null,
    },
    create: {
      email: adminEmail,
      name: adminName,
      emailVerified: true,
      role: USER_ROLES.ADMIN,
      isLocked: false,
    },
  });

  await prisma.account.upsert({
    where: { providerId_accountId: { providerId: "credential", accountId: adminUser.id } },
    update: { userId: adminUser.id, password: hashedPassword },
    create: {
      accountId: adminUser.id,
      providerId: "credential",
      userId: adminUser.id,
      password: hashedPassword,
    },
  });
}

async function seedDemoData() {
  const demoPassword = process.env.DEMO_USER_PASSWORD;
  if (!demoPassword) {
    return;
  }

  const ctx = await auth.$context;
  const hashedPassword = await ctx.password.hash(demoPassword);
  const [sportCategory, studyCategory, hcmut, uit] = await Promise.all([
    prisma.category.findUnique({ where: { slug: "the-thao" } }),
    prisma.category.findUnique({ where: { slug: "hoc-tap" } }),
    prisma.schoolDomain.findUnique({ where: { domain: "hcmut.edu.vn" } }),
    prisma.schoolDomain.findUnique({ where: { domain: "uit.edu.vn" } }),
  ]);
  if (!sportCategory || !studyCategory || !hcmut || !uit) return;

  const demoUsers = [
    { email: "an.sv@hcmut.edu.vn", name: "Nguyễn Minh An", schoolId: hcmut.id, phoneNumber: "0901234501", faculty: "Khoa học & Kỹ thuật Máy tính", studyYear: 3 },
    { email: "binh.sv@uit.edu.vn", name: "Trần Thanh Bình", schoolId: uit.id, phoneNumber: "0901234502", faculty: "Công nghệ Phần mềm", studyYear: 2 },
    { email: "chi.sv@hcmut.edu.vn", name: "Lê Bảo Chi", schoolId: hcmut.id, phoneNumber: "0901234503", faculty: "Kỹ thuật Xây dựng", studyYear: 4 },
  ];

  const createdUsers: Record<string, string> = {};
  for (const u of demoUsers) {
    const user = await prisma.user.upsert({
      where: { email: u.email },
      update: { name: u.name, schoolId: u.schoolId, phoneNumber: u.phoneNumber, faculty: u.faculty, studyYear: u.studyYear },
      create: { email: u.email, name: u.name, emailVerified: true, role: USER_ROLES.STUDENT, schoolId: u.schoolId, phoneNumber: u.phoneNumber, faculty: u.faculty, studyYear: u.studyYear },
    });
    await prisma.account.upsert({
      where: { providerId_accountId: { providerId: "credential", accountId: user.id } },
      update: { userId: user.id, password: hashedPassword },
      create: { accountId: user.id, providerId: "credential", userId: user.id, password: hashedPassword },
    });
    createdUsers[u.email] = user.id;
  }

  const pastStart = new Date(Date.now() - 12 * 60 * 60 * 1000);
  const existingPast = await prisma.activity.findFirst({ where: { ownerId: createdUsers["an.sv@hcmut.edu.vn"], title: "Ôn tập Cấu trúc dữ liệu (kèo đã qua <48h)" } });
  if (!existingPast) {
    const pastActivity = await prisma.activity.create({
      data: {
        ownerId: createdUsers["an.sv@hcmut.edu.vn"],
        categoryId: studyCategory.id,
        title: "Ôn tập Cấu trúc dữ liệu (kèo đã qua <48h)",
        description: "Kèo mẫu đã qua giờ hẹn chưa quá 48 giờ để test điểm danh và bom kèo.",
        startTime: pastStart,
        area: "Thủ Đức",
        meetingPoint: "Thư viện trung tâm ĐHQG, bàn số 4",
        slotsNeeded: 2,
        approvedCount: 1,
        status: "OPEN",
      },
    });
    await prisma.joinRequest.create({
      data: {
        activityId: pastActivity.id,
        userId: createdUsers["binh.sv@uit.edu.vn"],
        status: "APPROVED",
        reviewedAt: new Date(pastStart.getTime() - 4 * 60 * 60 * 1000),
      },
    });
  }
}

async function main() {
  await seedCategories();
  await seedSchoolDomains();
  await seedAdmin();
  await seedDemoData();
  console.log("Seed completed: categories, school domains, and admin account.");
}

main()
  .catch((err) => {
    console.error("Seed failed:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
