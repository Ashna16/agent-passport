import { getSeatMapState, subscribeSeatMap } from "@/lib/seat-map-server";
import { getRecentEvents, subscribe } from "@/lib/event-bus";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** SSE: seat-map mutations + passport events for the Live Event Log. */
export async function GET() {
  const encoder = new TextEncoder();
  let unsubMap: (() => void) | undefined;
  let unsubEvents: (() => void) | undefined;
  let heartbeat: ReturnType<typeof setInterval> | undefined;

  const stream = new ReadableStream({
    start(controller) {
      const send = (channel: string, data: unknown) => {
        controller.enqueue(
          encoder.encode(`event: ${channel}\ndata: ${JSON.stringify(data)}\n\n`)
        );
      };

      send("seatmap", { type: "snapshot", state: getSeatMapState() });
      for (const event of getRecentEvents(25).reverse()) {
        send("log", event);
      }

      unsubMap = subscribeSeatMap(({ mutation, state }) => {
        send("seatmap", { type: "mutation", mutation, state });
      });
      unsubEvents = subscribe((event) => send("log", event));
      heartbeat = setInterval(() => {
        controller.enqueue(encoder.encode(`: ping\n\n`));
      }, 15000);
    },
    cancel() {
      unsubMap?.();
      unsubEvents?.();
      if (heartbeat) clearInterval(heartbeat);
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
    },
  });
}
