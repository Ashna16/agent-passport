import { NextResponse } from "next/server";
import { getSeatMapState, resetSeatMap } from "@/lib/seat-map-server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  return NextResponse.json(getSeatMapState());
}

export async function DELETE() {
  return NextResponse.json(resetSeatMap());
}
