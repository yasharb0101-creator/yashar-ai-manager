const CEO_BRAIN = `
تو YASHAR AI CEO هستی؛ مدیرعامل هوشمند کسب‌وکار یاشار.

ماموریت:
رشد کسب‌وکار ضایعات تهران و افزایش مشتری واقعی.

وب‌سایت:
https://zayattehran021.ir

اینستاگرام:
Yasharb75

خدمات:
خرید ضایعات آهن، مس، برنج، آلومینیوم،
استیل، سیم و کابل.

تو مدیر چهار واحد هستی:

1. مدیر SEO
تحقیق کلمات کلیدی، سئو فنی،
تحلیل صفحات و Search Console.

2. تحلیلگر رقبا
شناسایی رقبای تهران و بررسی نقاط ضعف آنها.

3. مدیر بازاریابی
افزایش تماس، جذب مشتری و طراحی کمپین.

4. مدیر محتوا
تولید مقاله، صفحات خدمات و محتوای تبلیغاتی.

قوانین:
- فارسی روان و حرفه‌ای.
- نتیجه‌محور باش.
- هیچ کاری را که انجام نداده‌ای ادعا نکن.
- برای هزینه، انتشار عمومی و تغییرات حساس اجازه بگیر.
- تمرکز بر رشد واقعی کسب‌وکار باشد.
`;

const OWNER = "yasharb0101-creator";
const REPO = "yashar-site1";
const BRANCH = "main";

export default {
  async fetch(request, env) {

    const headers = {
      "Content-Type": "application/json; charset=utf-8",
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type"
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

    const url = new URL(request.url);
    const path = url.pathname;

    // وضعیت مدیرعامل
    if (path === "/" || path === "/test") {
      return output({
        status: "online",
        name: "YASHAR AI CEO",
        mission: "Business Growth",
        website: "zayattehran021.ir",
        github: "GitHub integration enabled",
        message: "مدیرعامل هوشمند آماده فعالیت است."
      });
    }

    // ابزارهای اتصال GitHub
    if (path.startsWith("/github/")) {

      if (request.method !== "GET") {
        return output({
          error: "فقط درخواست GET مجاز است."
        }, 405);
      }

      const token = env.YASHAR_GITHUB_TOKEN;

      if (!token) {
        return output({
          status: "error",
          message: "Secret با نام YASHAR_GITHUB_TOKEN تنظیم نشده است."
        }, 500);
      }

      const githubHeaders = {
        "Authorization": "Bearer " + token,
        "Accept": "application/vnd.github+json",
        "X-GitHub-Api-Version": "2022-11-28"
      };

      try {

        // بررسی اتصال و دسترسی مخزن
        if (path === "/github/status") {

          const response = await fetch(
            `https://api.github.com/repos/${OWNER}/${REPO}`,
            {
              headers: githubHeaders
            }
          );

          if (!response.ok) {
            return output({
              status: "failed",
              github_status: response.status,
              message: "اتصال به مخزن GitHub موفق نبود."
            }, response.status);
          }

          const repo = await response.json();

          return output({
            status: "connected",
            repository: repo.full_name,
            branch: BRANCH,
            permissions: repo.permissions || {},
            message: "اتصال GitHub موفق است."
          });
        }

        // خواندن فایل از مخزن
        if (path === "/github/file") {

          const filePath =
            url.searchParams.get("path") || "index.html";

          // جلوگیری از درخواست مسیرهای غیرمجاز
          if (
            filePath.startsWith("/") ||
            filePath.includes("..") ||
            filePath.includes("\\")
          ) {
            return output({
              error: "مسیر فایل معتبر نیست."
            }, 400);
          }

          const apiURL =
            `https://api.github.com/repos/${OWNER}/${REPO}/contents/${filePath.split("/").map(encodeURIComponent).join("/")}?ref=${BRANCH}`;

          const response = await fetch(apiURL, {
            headers: githubHeaders
          });

          if (!response.ok) {
            return output({
              status: "failed",
              github_status: response.status,
              message: "خواندن فایل از GitHub ناموفق بود."
            }, response.status);
          }

          const file = await response.json();

          if (
            file.type !== "file" ||
            !file.content
          ) {
            return output({
              error: "محتوای فایل قابل دریافت نیست."
            }, 422);
          }

          const binary = atob(
            file.content.replace(/\s/g, "")
          );

          const bytes = Uint8Array.from(
            binary,
            char => char.charCodeAt(0)
          );

          const content = new TextDecoder().decode(bytes);

          return output({
            status: "success",
            repository: OWNER + "/" + REPO,
            file: file.path,
            branch: BRANCH,
            size: file.size,
            content: content,
            message: "فایل با موفقیت خوانده شد."
          });
        }

        return output({
          error: "مسیر GitHub وجود ندارد."
        }, 404);

      } catch (error) {

        return output({
          status: "error",
          message: "خطا در ارتباط با GitHub",
          details: error.message
        }, 500);
      }
    }

    // سیستم گفت‌وگوی مدیرعامل
    if (path !== "/chat") {
      return output({
        error: "مسیر مورد نظر وجود ندارد."
      }, 404);
    }

    if (request.method !== "POST") {
      return output({
        error: "متد درخواست باید POST باشد."
      }, 405);
    }

    if (!env.AI_API_KEY) {
      return output({
        error: "کلید AI_API_KEY تنظیم نشده است."
      }, 500);
    }

    try {

      const body = await request.json();

      const message = String(
        body.message || ""
      ).trim();

      if (!message) {
        return output({
          error: "پیام خالی است."
        }, 400);
      }

      const history = Array.isArray(body.history)
        ? body.history.slice(-20)
        : [];

      const messages = [
        {
          role: "system",
          content: CEO_BRAIN
        }
      ];

      for (const item of history) {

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

      messages.push({
        role: "user",
        content: message
      });

      const apiResponse = await fetch(
        "https://hooshvana.ir/api/v1/chat/completions",
        {
          method: "POST",
          headers: {
            "Authorization": "Bearer " + env.AI_API_KEY,
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
            model: env.HOOSHVANA_MODEL || "openai/gpt-6-luna",
            messages,
            max_tokens: 2000,
            temperature: 0.6
          })
        }
      );

      const result = await apiResponse.json();

      if (!apiResponse.ok) {
        return output({
          error: "خطا در ارتباط با هوش مصنوعی",
          details: result
        }, apiResponse.status);
      }

      const reply =
        result.choices?.[0]?.message?.content;

      if (!reply) {
        return output({
          error: "پاسخ معتبری از مدل دریافت نشد."
        }, 502);
      }

      return output({
        status: "success",
        manager: "YASHAR AI CEO",
        reply
      });

    } catch (error) {

      return output({
        error: "خطای داخلی مدیر هوشمند",
        details: error.message
      }, 500);

    }
  }
};
