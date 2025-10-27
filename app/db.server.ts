// Temporarily disabled due to Prisma permission issues on Windows
// import { PrismaClient } from "@prisma/client";

// declare global {
//   // eslint-disable-next-line no-var
//   var prismaGlobal: PrismaClient;
// }

// if (process.env.NODE_ENV !== "production") {
//   if (!global.prismaGlobal) {
//     global.prismaGlobal = new PrismaClient();
//   }
// }

// const prisma = global.prismaGlobal ?? new PrismaClient();

// export default prisma;

// Mock database for now
export default {
  loyaltySettings: {
    findUnique: () => null,
    create: () => ({ shop: "mock-shop", pointsPerCurrency: 1 }),
    update: () => ({ shop: "mock-shop" }),
  },
  loyaltyCustomer: {
    findUnique: () => null,
    create: () => ({ shop: "mock-shop", customerId: "mock-customer" }),
    update: () => ({ shop: "mock-shop", customerId: "mock-customer" }),
    count: () => 0,
    aggregate: () => ({ _sum: { pointsBalance: 0 } }),
  },
  loyaltyTransaction: {
    create: () => ({ id: "mock-transaction" }),
    findMany: () => [],
    update: () => ({ id: "mock-transaction" }),
    count: () => 0,
  },
  loyaltyTier: {
    findMany: () => [],
    findUnique: () => null,
    create: () => ({ id: "mock-tier" }),
    update: () => ({ id: "mock-tier" }),
    delete: () => ({ id: "mock-tier" }),
    count: () => 0,
  },
  loyaltyRedemption: {
    create: () => ({ id: "mock-redemption" }),
    findMany: () => [],
    count: () => 0,
  },
  $transaction: (operations: any[]) => Promise.all(operations),
  $disconnect: () => Promise.resolve(),
};
