export default {
  async fetch(request, env) {
    const corsHeaders = {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type"
    };

    const json = (data, status = 200) =>
      new Response(JSON.stringify(data), {
        status,
        headers: {
          ...corsHeaders,
          "Content-Type": "application/json; charset=utf-8"
        }
      });

    if (request.method === "OPTIONS") {
      return new Response(null, { headers: corsHeaders });
    }

    const url = new URL(request.url);

    if (url.pathname === "/" || url.pathname === "/health") {
      return json({
        status: "online",
        name: "Yashar AI Manager",
        ai_key: Boolean(env.AI_API_KEY)
      });
    }

    // صفحه تست ربات با موبایل
    if (url.pathname === "/test" && request.method === "GET") {
      const html = `<!DOCTYPE html>
<html lang="fa" dir="rtl">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>تست مدیر هوشمند</title>
<style>
body{font-family:Tahoma,sans-serif;background:#101820;color:white;padding:20px}
.box{max-width:600px;margin:30px auto;background:#1d2935;padding:20px;border-radius:15px}
textarea{width:100%;height:100px;box-sizing:border-box;padding:12px;border-radius:8px;font:16px Tahoma}
button{width:100%;padding:14px;margin-top:12px;background:#16a085;color:white;border:0;border-radius:8px;font-size:17px}
#answer{white-space:pre-wrap;line-height:2;margin-top:20px;overflow-wrap:anywhere}
</style>
</head>
<body>
<div class="box">
<h2>مدیر هوشمند یاشار</h2>
<p>پیامت رو بنویس تا هوش مصنوعی پاسخ بده.</p>
<textarea id="message" placeholder="سلام، خودت رو معرفی کن..."></textarea>
<button onclick="sendMessage()">ارسال پیام</button>
<div id="answer"></div>
</div>
<script>
async function sendMessage(){
 const message=document.getElementById("message").value.trim();
 const answer=document.getElementById("answer");
 if(!message){answer.innerText="اول یک پیام بنویس.";return;}
 answer.innerText="در حال دریافت پاسخ...";
 try{
  const response=await fetch("/chat",{
   method:"POST",
   headers:{"Content-Type":"application/json"},
   body:JSON.stringify({message})
  });
  const data=await response.json();
  answer.innerText=data.reply || data.error || "پاسخی دریافت نشد.";
 }catch(e){
  answer.innerText="ارتباط برقرار نشد. دوباره امتحان کن.";
 }
}
</script>
</body>
</html>`;

      return new Response(html, {
        headers: {
          ...corsHeaders,
          "Content-Type": "text/html; charset=utf-8"
        }
      });
    }

    if (url.pathname === "/chat" && request.method === "POST") {
      if (!env.AI_API_KEY) {
        return json({ error: "کلید API در تنظیمات Worker پیدا نشد." }, 500);
      }

      try {
        const body = await request.json();

        let userMessage = "";

        if (typeof body.message === "string") {
          userMessage = body.message.trim();
        } else if (Array.isArray(body.messages)) {
          const lastUserMessage = [...body.messages]
            .reverse()
            .find(item => item && item.role === "user" &&
              typeof item.content === "string");

          if (lastUserMessage) {
            userMessage = lastUserMessage.content.trim();
          }
        }

        if (!userMessage) {
          return json({ error: "متن پیام خالی است." }, 400);
        }

        if (userMessage.length > 10000) {
          return json({ error: "پیام بیش از حد طولانی است." }, 413);
        }

        const aiResponse = await fetch(
          "https://hooshvana.ir/api/v1/chat/completions",
          {
            method: "POST",
            headers: {
              "Authorization": `Bearer ${env.AI_API_KEY}`,
              "Content-Type": "application/json"
            },
            body: JSON.stringify({
              model: "openai/gpt-6-luna",
              messages: [
                {
                  role: "system",
                  content: "تو مدیر هوشمند کسب‌وکار یاشار هستی. فارسی روان و دقیق پاسخ بده. در مدیریت، بازاریابی، سئو، تحلیل رقبا و جذب مشتری کمک کن. اگر اطلاعات کافی نداری، حدس نزن."
                },
                {
                  role: "user",
                  content: userMessage
                }
              ],
              max_tokens: 300
            }),
            signal: AbortSignal.timeout(30000)
          }
        );

        const result = await aiResponse.json();

        if (!aiResponse.ok) {
          return json({
            error: "سرویس هوشوانا پاسخ موفق نداد.",
            details: result.error?.message || result.message || `خطای سرویس: ${aiResponse.status}`
          }, 502);
        }

        const reply = result.choices?.[0]?.message?.content;

        if (!reply) {
          return json({
            error: "پاسخ قابل استفاده‌ای از هوشوانا دریافت نشد."
          }, 502);
        }

        return json({
          status: "success",
          reply
        });

      } catch (error) {
        return json({
          error: error.name === "TimeoutError"
            ? "زمان پاسخ‌گویی هوش مصنوعی تمام شد."
            : "خطا در پردازش درخواست.",
          details: error.message
        }, 500);
      }
    }

    return json({ error: "این مسیر وجود ندارد." }, 404);
  }
};
