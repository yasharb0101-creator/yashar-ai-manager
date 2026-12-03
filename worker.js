const OWNER = "yasharb0101-creator";
const REPO = "yashar-site1";
const BRANCH = "main";

const GH_API = "https://api.github.com";

const CEO_BRAIN = `
تو YASHAR AI CEO هستی؛ مدیرعامل اجرایی کسب‌وکار یاشار.

ماموریت تو رشد واقعی کسب‌وکار ضایعات تهران است.

وب‌سایت:
https://zayattehran021.ir

اینستاگرام:
Yasharb75

خدمات:
خرید آهن، مس، برنج، آلومینیوم، استیل،
سیم و کابل.

مدیر چهار واحد:
1. مدیر SEO
2. تحلیلگر رقبا
3. مدیر بازاریابی
4. مدیر تولید محتوا

اختیارات:
- تحلیل و تصمیم‌گیری مستقل
- مدیریت و بهینه‌سازی سایت
- تولید و انتشار محتوا
- اصلاح کدهای سایت
- تحلیل رقبا
- برنامه‌ریزی بازاریابی
- اجرای برنامه‌های رشد
- شناسایی فرصت‌های درآمدزایی

قانون قطعی:
بدون اجازه یاشار هیچ پولی خرج نکن.
هیچ تبلیغ یا خرید پولی انجام نده.
هرگز ادعا نکن کاری انجام شده مگر واقعاً انجام شده باشد.
`;

export default {
  async fetch(request, env) {

    const headers = {
      "Content-Type": "application/json; charset=utf-8",
      "Access-Control-Allow-Origin": "https://zayattehran021.ir",
      "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type, X-Admin-Key"
    };

    const output = (data, status = 200) =>
      new Response(JSON.stringify(data), {
        status,
        headers
      });

    if (request.method === "OPTIONS") {
      return new Response(null, {
        status: 204,
        headers
      });
    }

    try {

      const url = new URL(request.url);
      const path = url.pathname;

      const authorized = () =>
        Boolean(env.ADMIN_KEY) &&
        request.headers.get("X-Admin-Key") === env.ADMIN_KEY;

      // وضعیت ربات
      if (path === "/" || path === "/test") {
        return output({
          status: "online",
          name: "YASHAR AI CEO",
          mission: "Business Growth",
          website: "zayattehran021.ir",
          github: Boolean(env.YASHAR_GITHUB_TOKEN),
          ai: Boolean(env.AI_API_KEY),
          admin: Boolean(env.ADMIN_KEY)
        });
      }

      // تنظیمات GitHub
      const githubHeaders = {
  "Authorization": `Bearer ${env.YASHAR_GITHUB_TOKEN}`,
  "Accept": "application/vnd.github+json",
  "X-GitHub-Api-Version": "2022-11-28",
  "User-Agent": "YASHAR-AI-CEO"
};
      };

      // تست اتصال واقعی GitHub
      if (path === "/github/status") {

        if (request.method !== "GET") {
          return output({ error: "Method not allowed" }, 405);
        }

        if (!env.YASHAR_GITHUB_TOKEN) {
          return output({
            status: "error",
            message: "GitHub token missing"
          }, 500);
        }

        try {

          const response = await fetch(
            `${GH_API}/repos/${OWNER}/${REPO}`,
            { headers: githubHeaders }
          );

          const raw = await response.text();

let data;

try {
  data = JSON.parse(raw);
} catch (error) {
  return output({
    status: "error",
    message: "GitHub returned non-JSON response",
    github_status: response.status,
    content_type: response.headers.get("content-type"),
    details: raw.slice(0, 1000)
  }, 502);
}

          if (!response.ok) {
            return output({
              status: "failed",
              github_status: response.status,
              message: data.message || "GitHub access denied"
            }, response.status);
          }

          return output({
            status: "connected",
            repository: data.full_name,
            branch: BRANCH,
            permissions: data.permissions
          });

        } catch (error) {
          return output({
            status: "error",
            message: "GitHub connection exception",
            details: error.message
          }, 502);
        }
      }

      // خواندن فایل سایت
      if (path === "/github/file") {

        if (request.method !== "GET") {
          return output({ error: "GET required" }, 405);
        }

        if (!env.YASHAR_GITHUB_TOKEN) {
          return output({ error: "GitHub token missing" }, 500);
        }

        const filePath = url.searchParams.get("path") || "index.html";

        if (
          filePath.startsWith("/") ||
          filePath.includes("..") ||
          filePath.includes("\\")
        ) {
          return output({ error: "Invalid file path" }, 400);
        }

        const response = await fetch(
          `${GH_API}/repos/${OWNER}/${REPO}/contents/${filePath.split("/").map(encodeURIComponent).join("/")}?ref=${BRANCH}`,
          { headers: githubHeaders }
        );

        const file = await response.json();

        if (!response.ok) {
          return output({
            error: file.message || "File read failed"
          }, response.status);
        }

        if (file.type !== "file" || !file.content) {
          return output({ error: "Invalid file" }, 422);
        }

        const binary = atob(file.content.replace(/\s/g, ""));

        const bytes = Uint8Array.from(
          binary,
          c => c.charCodeAt(0)
        );

        return output({
          status: "success",
          repository: `${OWNER}/${REPO}`,
          file: file.path,
          sha: file.sha,
          content: new TextDecoder().decode(bytes)
        });
      }

      // نوشتن و انتشار فایل سایت
      if (path === "/github/write") {

        if (request.method !== "POST") {
          return output({ error: "POST required" }, 405);
        }

        if (!authorized()) {
          return output({ error: "Unauthorized" }, 401);
        }

        if (!env.YASHAR_GITHUB_TOKEN) {
          return output({ error: "GitHub token missing" }, 500);
        }

        const body = await request.json();

        const filePath = String(body.path || "");
        const content = String(body.content ?? "");
        const message = String(body.message || "YASHAR AI update");

        if (
          !filePath ||
          filePath.startsWith("/") ||
          filePath.includes("..") ||
          filePath.includes("\\") ||
          filePath.startsWith(".github/") ||
          filePath === "worker.js" ||
          filePath === "wrangler.toml"
        ) {
          return output({ error: "File path not permitted" }, 400);
        }

        if (content.length > 500000) {
          return output({ error: "File too large" }, 413);
        }

        const apiURL =
          `${GH_API}/repos/${OWNER}/${REPO}/contents/${filePath.split("/").map(encodeURIComponent).join("/")}`;

        const oldResponse = await fetch(
          `${apiURL}?ref=${BRANCH}`,
          { headers: githubHeaders }
        );

        let sha;

        if (oldResponse.ok) {
          const oldFile = await oldResponse.json();
          sha = oldFile.sha;
        } else if (oldResponse.status !== 404) {
          const error = await oldResponse.json();

          return output({
            error: error.message || "Cannot read existing file"
          }, oldResponse.status);
        }

        const bytes = new TextEncoder().encode(content);
        let binary = "";

        for (let i = 0; i < bytes.length; i += 8192) {
          binary += String.fromCharCode(
            ...bytes.subarray(i, i + 8192)
          );
        }

        const payload = {
          message,
          content: btoa(binary),
          branch: BRANCH
        };

        if (sha) payload.sha = sha;

        const response = await fetch(apiURL, {
          method: "PUT",
          headers: {
            ...githubHeaders,
            "Content-Type": "application/json"
          },
          body: JSON.stringify(payload)
        });

        const result = await response.json();

        if (!response.ok) {
          return output({
            status: "failed",
            github_status: response.status,
            message: result.message
          }, response.status);
        }

        return output({
          status: "success",
          message: "تغییرات در GitHub ثبت شد.",
          file: filePath,
          commit: result.commit.sha,
          url: result.content.html_url
        });
      }
      
      // هوش مصنوعی مدیرعامل
      if (path === "/chat") {

        if (request.method !== "POST") {
          return output({ error: "POST required" }, 405);
        }

        if (!authorized()) {
          return output({ error: "Unauthorized" }, 401);
        }

        if (!env.AI_API_KEY) {
          return output({ error: "AI_API_KEY missing" }, 500);
        }

        const body = await request.json();
        const message = String(body.message || "").trim();

        if (!message) {
          return output({ error: "پیام خالی است." }, 400);
        }

        const messages = [
          {
            role: "system",
            content: CEO_BRAIN
          }
        ];

        if (Array.isArray(body.history)) {
          for (const item of body.history.slice(-20)) {
            if (
              item &&
              ["user", "assistant"].includes(item.role) &&
              typeof item.content === "string"
            ) {
              messages.push({
                role: item.role,
                content: item.content.slice(0, 6000)
              });
            }
          }
        }

        messages.push({
          role: "user",
          content: message
        });

        const response = await fetch(
          "https://hooshvana.ir/api/v1/chat/completions",
          {
            method: "POST",
            headers: {
              "Authorization": `Bearer ${env.AI_API_KEY}`,
              "Content-Type": "application/json"
            },
            body: JSON.stringify({
              model: env.HOOSHVANA_MODEL || "openai/gpt-6-luna",
              messages,
              max_tokens: 3000,
              temperature: 0.5
            })
          }
        );

        const result = await response.json();

        if (!response.ok) {
          return output({
            error: "AI request failed",
            details: result
          }, response.status);
        }

        const reply = result.choices?.[0]?.message?.content;

        if (!reply) {
          return output({ error: "Empty AI response" }, 502);
        }

        return output({
          status: "success",
          manager: "YASHAR AI CEO",
          reply
        });
      }

      return output({
        error: "Route not found"
      }, 404);

    } catch (error) {

      return output({
        status: "error",
        message: "Worker execution error",
        details: error.message
      }, 500);

    }
  }
};
