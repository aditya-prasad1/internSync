import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { getApplications } from "@/lib/getApplications";

export const GET = auth(async (req) => {
  try {
    const userId = req.auth?.user?.id;

    if (!userId) {
      return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
    }

    const applications = await getApplications(userId);

    return NextResponse.json(applications);
  } catch (error) {
    console.error(error);

    return NextResponse.json(
      { error: "Failed to fetch applications" },
      { status: 500 }
    );
  }
});