// Extend Express.User (merged by @types/passport into Request.user)
declare global {
  namespace Express {
    interface User {
      id: string        // Prisma user id
      sub?: string      // JWT subject alias
      userId?: string   // legacy alias
      role: string
    }
  }
}

export {}
