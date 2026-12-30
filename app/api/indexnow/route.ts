import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { notifyStoreIndexNow } from "@/lib/indexnow";

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  const supabaseUrl =
    process.env.NEXT_PUBLIC_SUPABASE_URL;

  const supabaseAnonKey =
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (
    !supabaseUrl ||
    !supabaseAnonKey ||
    !process.env.INDEXNOW_KEY?.trim()
  ) {
    return NextResponse.json(
      { error: "IndexNow configuration missing" },
      { status: 500 }
    );
  }

  const authorization =
    request.headers.get("authorization");

  if (!authorization?.startsWith("Bearer ")) {
    return NextResponse.json(
      { error: "Unauthorized" },
      { status: 401 }
    );
  }

  const accessToken = authorization.slice(7);

  try {
    const supabase = createClient(
      supabaseUrl,
      supabaseAnonKey,
      {
        global: {
          headers: {
            Authorization: `Bearer ${accessToken}`,
          },
        },
        auth: {
          persistSession: false,
          autoRefreshToken: false,
        },
      }
    );

    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser(accessToken);

    if (authError || !user) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 }
      );
    }

    const {
      data: storeSlug,
      error: claimError,
    } = await supabase.rpc(
      "claim_indexnow_store"
    );

    if (claimError) {
      console.error("IndexNow claim error:", claimError);

      return NextResponse.json(
        { error: "Notification preparation failed" },
        { status: 500 }
      );
    }

    if (typeof storeSlug !== "string" || !storeSlug) {
      return NextResponse.json({
        success: true,
        submitted: false,
        skipped: true,
      });
    }

    const submitted =
      await notifyStoreIndexNow(storeSlug);

    return NextResponse.json(
      {
        success: submitted,
        submitted,
      },
      { status: submitted ? 200 : 502 }
    );
  } catch (error) {
    console.error("IndexNow route error:", error);

    return NextResponse.json(
      { error: "Notification failed" },
      { status: 500 }
    );
  }
}
