export default async function handler(req, res) {
  if (req.method !== "GET") {
    return res.status(405).json({ error: "GET_REQUIRED" });
  }

  const key = process.env.MH24ADMIN;

  if (!key) {
    return res.status(500).json({
      success: false,
      error: "API_KEY_MISSING"
    });
  }

  try {
    const response = await fetch(
      "https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": key
        },
        body: JSON.stringify({
          contents: [{
            parts: [{
              text: "Reply with exactly: MH24 AI CONNECTED"
            }]
          }]
        })
      }
    );

    const data = await response.json();

    if (!response.ok) {
      return res.status(200).json({
        success: false,
        status: response.status,
        error: data.error?.message || "Gemini API failed"
      });
    }

    const reply = data.candidates?.[0]?.content?.parts
      ?.map(part => part.text || "")
      .join("");

    return res.status(200).json({
      success: true,
      reply: reply || "EMPTY RESPONSE"
    });

  } catch (error) {
    return res.status(200).json({
      success: false,
      error: error.message
    });
  }
}
