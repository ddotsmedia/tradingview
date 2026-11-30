import createMiddleware from "next-intl/middleware";
import { routing } from "./i18n/routing";

export default createMiddleware(routing);

// Skip API routes, Next internals and static files
export const config = { matcher: ["/((?!api|_next|_vercel|.*\\..*).*)"] };
