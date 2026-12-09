import {
  ProxyError,
  proxyFetch,
} from "@/core/services/proxy/proxyClient";

/* =========================
   Page of the newspaper

   games/pages/<page>.pdf (docs/games-contract.md §4.1): the
   original page, which prints the solution, published from the
   day after the issue (§4.7). Read raw through the proxy
   (/api/s3/read, store=data), never kept on the device.
========================= */

export function pageFile(
  page: string
): string {
  return `games/pages/${page}.pdf`;
}

export async function fetchPage(
  page: string
): Promise<File> {
  let response: Response;

  try {
    response =
      await proxyFetch(
        "/api/s3/read",
        { params: { store: "data", key: pageFile(page) } }
      );

  } catch (err) {
    throw new Error(
      err instanceof ProxyError && (err.kind === "unreachable" || err.kind === "timeout")
        ? "Les services de la maison ne répondent pas : réessaie plus tard."
        : err instanceof ProxyError && err.kind === "environment"
          ? "Pas connecté aux services de la maison."
          : err instanceof Error ? err.message : String(err)
    );
  }

  if (!response.ok) {
    throw new Error(
      response.status === 404
        ? "La page n'est pas encore publiée."
        : `Page non lue (HTTP ${response.status}).`
    );
  }

  return new File(
    [await response.blob()],
    `24 heures ${page}.pdf`,
    { type: "application/pdf" }
  );
}
