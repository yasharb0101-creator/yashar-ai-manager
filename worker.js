export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    const headers = {
      "Content-Type": "application/json; charset=utf-8",
      "Access-Control-Allow-Origin": "*"
    };

    if (request.method === "OPTIONS") {
      return new Response(null, { headers });
    }

    if (url.pathname === "/") {
      return Response.json({
        status: "online",
        name: "Yashar AI Manager",
        message: "مدیر هوشمند آماده است"
      });
    }

    if (url.pathname === "/health") {
      return Response.json({
        status: "healthy",
        ai_key: !!env.AI_API_KEY
      });
    }

    if (url.pathname === "/chat" && request.method === "POST") {
      return Response.json({
        status: "received",
        message: "درخواست شما دریافت شد"
      }, { headers });
    }

    return Response.json({
      error: "Route not found"
    }, { status: 404, headers });
  }
};
