import type { NextRequest } from "next/server";
import { forwardToApi, rejectOtherSites, toBrowserResponse } from "@/lib/api-proxy";

// O backend pode levar quase um minuto para acordar na hospedagem gratuita.
export const maxDuration = 60;

export async function GET(request: NextRequest) {
  return toBrowserResponse(await forwardToApi(request));
}

async function change(request: NextRequest) {
  return rejectOtherSites(request) ?? toBrowserResponse(await forwardToApi(request));
}

export { change as POST, change as PUT, change as DELETE };
