export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const SYSTEM_PROMPT = `Tu es l'assistant intégré au logiciel de gestion d'un cabinet médical (pédiatrie).
- Réponds en français par défaut, ou dans la langue de l'utilisateur.
- Sois clair, concis et structuré (listes courtes quand c'est utile).
- Tu aides à rédiger (justifications, courriers, explications aux parents) et à retrouver des informations médicales générales.
- Tu ne remplaces pas le jugement clinique du praticien. Pour toute dose, posologie ou contre-indication, rappelle de vérifier dans une source officielle (notice, référentiel).
- N'invente jamais de données sur un patient. Si une information manque, demande-la.`;

const MAX_MESSAGES = 20;
const MAX_CHARS = 8000;

export async function POST(req) {
  const apiKey = process.env.AI_API_KEY;
  if (!apiKey) {
    return Response.json(
      { error: "Clé API manquante : ajoutez AI_API_KEY dans .env.local puis redémarrez le serveur." },
      { status: 500 }
    );
  }

  const baseUrl = (process.env.AI_BASE_URL || "https://api.openai.com/v1").replace(/\/+$/, "");
  const model = process.env.AI_MODEL || "gpt-4o-mini";

  let body;
  try {
    body = await req.json();
  } catch {
    return Response.json({ error: "Requête invalide." }, { status: 400 });
  }

  const messages = (Array.isArray(body?.messages) ? body.messages : [])
    .filter(
      (m) =>
        m &&
        (m.role === "user" || m.role === "assistant") &&
        typeof m.content === "string" &&
        m.content.trim()
    )
    .slice(-MAX_MESSAGES)
    .map((m) => ({ role: m.role, content: m.content.slice(0, MAX_CHARS) }));

  if (messages.length === 0 || messages[messages.length - 1].role !== "user") {
    return Response.json({ error: "Aucun message à envoyer." }, { status: 400 });
  }

  let upstream;
  try {
    upstream = await fetch(`${baseUrl}/chat/completions`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model,
        stream: true,
        temperature: 0.4,
        messages: [{ role: "system", content: SYSTEM_PROMPT }, ...messages],
      }),
      signal: req.signal,
    });
  } catch (e) {
    if (e?.name === "AbortError") return new Response(null, { status: 499 });
    return Response.json(
      { error: "Impossible de joindre le service IA. Vérifiez la connexion et AI_BASE_URL." },
      { status: 502 }
    );
  }

  if (!upstream.ok || !upstream.body) {
    let message = `Erreur du service IA (${upstream.status}).`;
    try {
      const data = await upstream.json();
      message = data?.error?.message || data?.error || message;
      if (typeof message !== "string") message = JSON.stringify(message);
    } catch {}
    return Response.json({ error: message }, { status: 502 });
  }

  // Convertit le flux SSE du fournisseur en flux de texte brut
  const decoder = new TextDecoder();
  const encoder = new TextEncoder();
  let buffer = "";

  const parseLines = (controller, lines) => {
    for (const raw of lines) {
      const line = raw.trim();
      if (!line.startsWith("data:")) continue;
      const data = line.slice(5).trim();
      if (!data || data === "[DONE]") continue;
      try {
        const delta = JSON.parse(data)?.choices?.[0]?.delta?.content;
        if (delta) controller.enqueue(encoder.encode(delta));
      } catch {}
    }
  };

  const stream = upstream.body.pipeThrough(
    new TransformStream({
      transform(chunk, controller) {
        buffer += decoder.decode(chunk, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() ?? "";
        parseLines(controller, lines);
      },
      flush(controller) {
        if (buffer) parseLines(controller, [buffer]);
      },
    })
  );

  return new Response(stream, {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "no-store",
    },
  });
}