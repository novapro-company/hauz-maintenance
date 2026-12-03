import { getDb } from "@/db";
import { runServiceDueJob } from "@/lib/rules";

export const dynamic = "force-dynamic";

// Called once a day (see vercel.json). Protected by CRON_SECRET in production.
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (secret) {
    if (req.headers.get("authorization") !== `Bearer ${secret}`) {
      return new Response("Unauthorized", { status: 401 });
    }
  } else if (process.env.NODE_ENV === "production") {
    return new Response("CRON_SECRET is not set", { status: 500 });
  }
  const db = await getDb();
  const result = await runServiceDueJob(db);
  return Response.json(result);
}
