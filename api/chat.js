export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");

  if (req.method !== "POST") {
    return res.status(405).json({ error: "POST required" });
  }

  const apiKey = process.env.MH24ADMIN;

  if (!apiKey) {
    return res.status(500).json({ error: "API_KEY_MISSING" });
  }

  try {
    const { message, history = [] } = req.body || {};

    if (typeof message !== "string" || !message.trim()) {
      return res.status(400).json({ error: "MESSAGE_REQUIRED" });
    }

    const safeHistory = Array.isArray(history)
      ? history.slice(-8).filter(item =>
          ["user", "model"].includes(item.role) &&
          typeof item.text === "string"
        )
      : [];

    const contents = safeHistory.map(item => ({
      role: item.role,
      parts: [{ text: item.text.slice(0, 2000) }]
    }));

    contents.push({
      role: "user",
      parts: [{ text: message.trim().slice(0, 2000) }]
    });

    const response = await fetch(
      "https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": apiKey
        },
        body: JSON.stringify({
          systemInstruction: {
            parts: [{
              text: "You are MH24 Smart Buddy, a friendly assistant for MH24 Basket grocery delivery customers. Reply in the language used by the customer. Give short, helpful answers. Never claim to place orders or access customer accounts."
            }]
          },
          contents,
          generationConfig: {
            temperature: 0.7,
            maxOutputTokens: 500
          }
        })
      }
    );

    const data = await response.json();

    if (!response.ok) {
      console.error("Gemini error:", response.status, data.error?.message);

      return res.status(502).json({
        error: "GEMINI_ERROR",
        status: response.status,
        details: data.error?.message || "Unknown error"
      });
    }

    const reply = data.candidates?.[0]?.content?.parts
      ?.map(part => part.text || "")
      .join("")
      .trim();

    if (!reply) {
      return res.status(502).json({ error: "EMPTY_RESPONSE" });
    }

    return res.status(200).json({ reply });

  } catch (error) {
    console.error("Server error:", error.message);

    return res.status(500).json({
      error: "SERVER_ERROR",
      details: error.message
    });
  }
}
