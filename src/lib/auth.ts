import { betterAuth } from "better-auth";
import { APIError } from "better-auth/api";
import { nextCookies } from "better-auth/next-js";
import { MssqlDialect } from "kysely";
import * as Tarn from "tarn";
import * as Tedious from "tedious";
import { prisma } from "./prisma";
import { USER_ROLES } from "./domain/constants";

function getMssqlConnectionOptions() {
  const host = process.env.MSSQL_HOST ?? "localhost";
  const port = Number(process.env.MSSQL_PORT ?? "1433");
  const database = process.env.MSSQL_DATABASE ?? "KeoNe";
  const userName = process.env.MSSQL_USER ?? "sa";
  const password = process.env.MSSQL_SA_PASSWORD;
  const encrypt = process.env.MSSQL_ENCRYPT !== "false";
  const trustServerCertificate =
    process.env.MSSQL_TRUST_SERVER_CERTIFICATE !== "false";

  if (!password) {
    throw new Error("MSSQL_SA_PASSWORD environment variable is not set.");
  }

  return {
    server: host,
    authentication: {
      type: "default" as const,
      options: {
        userName,
        password,
      },
    },
    options: {
      port,
      database,
      encrypt,
      trustServerCertificate,
    },
  };
}

const globalForDialect = globalThis as unknown as {
  mssqlDialect: MssqlDialect | undefined;
};

function getMssqlDialect(): MssqlDialect {
  if (globalForDialect.mssqlDialect) {
    return globalForDialect.mssqlDialect;
  }

  const dialect = new MssqlDialect({
    tarn: {
      ...Tarn,
      options: {
        min: 0,
        max: 10,
      },
    },
    tedious: {
      ...Tedious,
      TYPES: {
        ...Tedious.TYPES,
        DateTime: Tedious.TYPES.DateTime2,
      },
      connectionFactory: () =>
        new Tedious.Connection(getMssqlConnectionOptions()),
    },
  });

  if (process.env.NODE_ENV !== "production") {
    globalForDialect.mssqlDialect = dialect;
  }

  return dialect;
}

const secret = process.env.BETTER_AUTH_SECRET;
if (!secret || secret.length < 32) {
  throw new Error("BETTER_AUTH_SECRET must contain at least 32 characters.");
}

export const auth = betterAuth({
  database: {
    dialect: getMssqlDialect(),
    type: "mssql",
  },
  secret,
  baseURL: process.env.BETTER_AUTH_URL ?? "http://localhost:3000",
  emailAndPassword: {
    enabled: true,
    minPasswordLength: 8,
  },
  rateLimit: {
    enabled: true,
    window: 60,
    max: 20,
  },
  user: {
    additionalFields: {
      role: {
        type: "string",
        defaultValue: USER_ROLES.STUDENT,
        input: false,
      },
      phoneNumber: {
        type: "string",
        required: false,
      },
      schoolId: {
        type: "string",
        required: false,
        input: false,
      },
      studentCode: {
        type: "string",
        required: false,
      },
      faculty: {
        type: "string",
        required: false,
      },
      studyYear: {
        type: "number",
        required: false,
      },
      isLocked: {
        type: "boolean",
        defaultValue: false,
        input: false,
      },
    },
  },
  databaseHooks: {
    user: {
      create: {
        before: async (user) => {
          // Admin bootstrap accounts may use any configured domain.
          if (user.role === USER_ROLES.ADMIN) {
            return { data: user };
          }

          const emailParts = user.email.toLowerCase().trim().split("@");
          const domain = emailParts.length === 2 ? emailParts[1] : "";
          if (!domain) {
            throw new APIError("BAD_REQUEST", {
              message: "Email không hợp lệ.",
            });
          }

          const schoolDomain = await prisma.schoolDomain.findFirst({
            where: {
              domain,
              isActive: true,
            },
          });

          if (!schoolDomain) {
            throw new APIError("BAD_REQUEST", {
              message:
                "Email phải thuộc tên miền trường đại học được hỗ trợ.",
            });
          }

          return {
            data: {
              ...user,
              email: user.email.toLowerCase().trim(),
              schoolId: schoolDomain.id,
              role: USER_ROLES.STUDENT,
              isLocked: false,
            },
          };
        },
      },
    },
    session: {
      create: {
        before: async (session) => {
          const dbUser = await prisma.user.findUnique({
            where: { id: session.userId },
            select: { isLocked: true },
          });

          if (dbUser?.isLocked) {
            throw new APIError("FORBIDDEN", {
              message: "Tài khoản của bạn đã bị khóa bởi quản trị viên.",
            });
          }
        },
      },
    },
  },
  plugins: [nextCookies()],
});
