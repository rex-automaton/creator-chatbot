import { NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function POST(req: NextRequest) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return Response.json({ error: "Unauthorized" }, { status: 401 });

  const { creatorId } = await req.json();

  const { data: creator } = await supabase
    .from("creators")
    .select("id")
    .eq("id", creatorId)
    .eq("user_id", user.id)
    .single();
  if (!creator) return Response.json({ error: "Creator not found" }, { status: 404 });

  const workerUrl = process.env.WORKER_URL || "http://localhost:3001";
  const response = await fetch(`${workerUrl}/ingest`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${process.env.WORKER_API_SECRET}`,
    },
    body: JSON.stringify({ creatorId }),
  });

  if (!response.ok)
    return Response.json({ error: "Failed to trigger ingestion" }, { status: 500 });
  return Response.json({ status: "started" });
}
