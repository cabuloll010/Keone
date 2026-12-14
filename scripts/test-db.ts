import "dotenv/config";
import { prisma } from "../src/lib/prisma";
import { auth } from "../src/lib/auth";

async function main() {
  // 1. Prisma SQL Server connection test
  await prisma.$queryRaw`SELECT 1 AS ok`;
  console.log("PASS: Prisma SQL Server connection");

  // 2. Insert and read test
  const catCount = await prisma.category.count();
  const domainCount = await prisma.schoolDomain.count();
  console.log(`PASS: Read test (categories=${catCount}, schoolDomains=${domainCount})`);

  // 3. Better Auth MSSQL adapter context test
  const ctx = await auth.$context;
  const adapterUserCount = await ctx.adapter.count({ model: "user" });
  console.log(`PASS: Better Auth MSSQL adapter (users=${adapterUserCount})`);
}

main()
  .catch((err) => {
    console.error("FAIL: Database verification error:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
