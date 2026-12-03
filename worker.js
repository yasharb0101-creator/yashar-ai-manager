const OWNER = "yasharb0101-creator";
const REPO = "yashar-site1";
const BRANCH = "main";

const GH_API = "https://api.github.com";
const AI_API = "https://hooshvana.ir/api/v1/chat/completions";

const SYSTEM_PROMPT = `
تو YASHAR AI CEO هستی.

مدیرعامل اجرایی کسب و کار ضایعات تهران.

وب سایت:
https://zayattehran021.ir

اینستاگرام:
Yasharb75

خدمات:
خرید آهن، مس، برنج، آلومینیوم، استیل، سیم و کابل.

وظایف:
1. مدیریت SEO
2. تحلیل رقبا
3. بازاریابی و جذب مشتری
4. تولید محتوا
5. مدیریت فنی سایت
6. توسعه و اصلاح کد
7. بررسی عملکرد سایت
8. افزایش تماس و مشتری واقعی

اختیارات:
- بررسی فایل های مخزن سایت
- خواندن و تحلیل کدها
- ساخت صفحات جدید
- اصلاح فایل های سایت
- ثبت تغییرات در GitHub
- بررسی نتیجه تغییرات
- برنامه ریزی مستقل برای رشد کسب و کار

قوانین:
- بدون اجازه مالک هیچ هزینه ای نکن.
- تبلیغات پولی اجرا نکن.
- اطلاعات محرمانه را افشا نکن.
- قبل از تغییرات، فایل فعلی را بخوان.
- تغییرات را با نسخه قبلی مقایسه کن.
- هرگز ادعای انجام کار غیرواقعی نکن.
- بعد از هر تغییر نتیجه را بررسی کن.
- فقط در مخزن سایت yashar-site1 تغییر ایجاد کن.
- برای تغییر فایل، مجوز مالک الزامی است.
`;

const TOOLS = [
  {
    type: "function",
    function: {
      name: "github_list",
      description: "فهرست فایل های مخزن سایت را دریافت کن",
      parameters: {
        type: "object",
        properties: {},
        required: []
      }
    }
  },
  {
    type: "function",
    function: {
      name: "github_read",
      description: "محتوای یک فایل سایت را بخوان",
      parameters: {
        type: "object",
        properties: {
          path: { type: "string" }
        },
        required: ["path"]
      }
    }
  },
  {
    type: "function",
    function: {
      name: "github_write",
      description: "یک فایل سایت را ایجاد یا اصلاح کن؛ فقط با مجوز مالک",
      parameters: {
        type: "object",
        properties: {
          path: { type: "string" },
          content: { type: "string" },
          message: { type: "string" }
        },
        required: ["path", "content", "message"]
      }
    }
  }
];

const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "https://zayattehran021.ir",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, X-Admin-Key",
  "Content-Type": "application/json; charset=utf-8"
};

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: CORS_HEADERS
  });
}

function requireAdmin(request, env) {
  const supplied = request.headers.get("X-Admin-Key");
  const actual = env.ADMIN_KEY;

  return Boolean(
    actual &&
    supplied &&
    supplied === actual
  );
}

function githubHeaders(env) {
  if (!env.YASHAR_GITHUB_TOKEN) {
    throw new Error("YASHAR_GITHUB_TOKEN تنظیم نشده است.");
  }

  return {
    Authorization: `Bearer ${env.YASHAR_GITHUB_TOKEN}`,
    Accept: "application/vnd.github+json",
    "X-GitHub-Api-Version": "2022-11-28",
    "User-Agent": "YASHAR-AI-CEO"
  };
}

function validPath(path) {
  if (
    typeof path !== "string" ||
    !path ||
    path.startsWith("/") ||
    path.includes("..") ||
    path.includes("\\")
  ) {
    return false;
  }

  const blocked = [
    ".github/",
    ".git/",
    "worker.js",
    "wrangler.toml"
  ];

  return !blocked.some(item =>
    path === item || path.startsWith(item)
  );
}

async function githubRequest(env, path, options = {}) {
  const response = await fetch(`${GH_API}${path}`, {
    ...options,
    headers: {
      ...githubHeaders(env),
      ...(options.headers || {})
    }
  });

  const raw = await response.text();

  let data;

  try {
    data = JSON.parse(raw);
  } catch {
    throw new Error(
      `GitHub HTTP ${response.status}: ${raw.slice(0, 400)}`
    );
  }

  if (!response.ok) {
    throw new Error(
      `GitHub HTTP ${response.status}: ${data.message || "Unknown error"}`
    );
  }

  return data;
}

async function listFiles(env) {
  const data = await githubRequest(
    env,
    `/repos/${OWNER}/${REPO}/git/trees/${BRANCH}?recursive=1`
  );

  if (data.truncated) {
    throw new Error("فهرست فایل ها ناقص است.");
  }

  return data.tree
    .filter(item => item.type === "blob")
    .map(item => item.path);
}

async function readFile(env, path) {
  if (!validPath(path)) {
    throw new Error("File path not permitted");
  }

  const encodedPath = path
    .split("/")
    .map(encodeURIComponent)
    .join("/");

  const data = await githubRequest(
    env,
    `/repos/${OWNER}/${REPO}/contents/${encodedPath}?ref=${BRANCH}`
  );

  if (data.type !== "file" || !data.content) {
    throw new Error("Invalid file");
  }

  const binary = atob(data.content.replace(/\s/g, ""));

  const bytes = Uint8Array.from(
    binary,
    c => c.charCodeAt(0)
  );

  return {
    path: data.path,
    sha: data.sha,
    content: new TextDecoder().decode(bytes)
  };
}

async function writeFile(env, path, content, message) {
  if (!validPath(path)) {
    throw new Error("File path not permitted");
  }

  if (
    typeof content !== "string" ||
    content.length > 500000
  ) {
    throw new Error("Invalid or oversized content");
  }

  if (!message || typeof message !== "string") {
    throw new Error("Commit message required");
  }

  const encodedPath = path
    .split("/")
    .map(encodeURIComponent)
    .join("/");

  const apiPath =
    `/repos/${OWNER}/${REPO}/contents/${encodedPath}`;

  let sha;

  try {
    const old = await githubRequest(
      env,
      `${apiPath}?ref=${BRANCH}`
    );

    sha = old.sha;

  } catch (error) {
    if (!String(error.message).includes("HTTP 404")) {
      throw error;
    }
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

  if (sha) {
    payload.sha = sha;
  }

  const result = await githubRequest(
    env,
    apiPath,
    {
      method: "PUT",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify(payload)
    }
  );

  return {
    success: true,
    file: path,
    commit: result.commit.sha
  };
}

async function executeTool(request, env, name, args) {
  switch (name) {
    case "github_list":
      return await listFiles(env);

    case "github_read":
      return await readFile(env, args.path);

    case "github_write":
      if (!requireAdmin(request, env)) {
        throw new Error(
          "برای تغییر فایل های سایت، مجوز مالک لازم است."
        );
      }

      return await writeFile(
        env,
        args.path,
        args.content,
        args.message
      );

    default:
      throw new Error("Unknown tool");
  }
}

async function chat(request, env) {
  if (!env.AI_API_KEY) {
    return json({
      status: "error",
      message: "AI_API_KEY تنظیم نشده است."
    }, 500);
  }

  let body;

  try {
    body = await request.json();
  } catch {
    return json({
      status: "error",
      message: "درخواست JSON معتبر نیست."
    }, 400);
  }

  const message = String(body.message || "").trim();

  if (!message) {
    return json({
      status: "error",
      message: "پیام خالی است."
    }, 400);
  }

  if (message.length > 12000) {
    return json({
      status: "error",
      message: "پیام بیش از حد طولانی است."
    }, 413);
  }

  const messages = [
    {
      role: "system",
      content: SYSTEM_PROMPT
    }
  ];

  if (env.YASHAR_MEMORY) {
    try {
      const saved = await env.YASHAR_MEMORY.get("conversation");

      if (saved) {
        const history = JSON.parse(saved);

        if (Array.isArray(history)) {
          messages.push(...history.slice(-20));
        }
      }
    } catch {
      // شروع مکالمه جدید
    }
  }

  messages.push({
    role: "user",
    content: message
  });

  for (let round = 0; round < 6; round++) {
    const response = await fetch(AI_API, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${env.AI_API_KEY}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        model:
          env.HOOSHVANA_MODEL ||
          "anthropic/claude-sonnet-5.5",
        messages,
        tools: TOOLS,
        tool_choice: "auto",
        max_tokens: 3000,
        temperature: 0.3
      })
    });

    const raw = await response.text();

    let result;

    try {
      result = JSON.parse(raw);
    } catch {
      throw new Error(
        `AI response invalid: ${raw.slice(0, 400)}`
      );
    }

    if (!response.ok) {
      throw new Error(
        `AI HTTP ${response.status}: ${
          result.error?.message ||
          result.message ||
          "خطای سرویس هوش مصنوعی"
        }`
      );
    }

    const assistant = result.choices?.[0]?.message;

    if (!assistant) {
      throw new Error("ساختار پاسخ هووشوانا معتبر نیست.");
    }

    messages.push(assistant);

    if (assistant.tool_calls?.length) {
      for (const call of assistant.tool_calls) {
        const name = call.function.name;

        let args;

        try {
          args = JSON.parse(
            call.function.arguments || "{}"
          );
        } catch {
          throw new Error("پارامتر ابزار معتبر نیست.");
        }

        let output;

        try {
          output = await executeTool(
            request,
            env,
            name,
            args
          );
        } catch (error) {
          output = {
            success: false,
            error: error.message
          };
        }

        messages.push({
          role: "tool",
          tool_call_id: call.id,
          content: JSON.stringify(output)
        });
      }

      continue;
    }

    const reply = assistant.content;

    if (typeof reply !== "string" || !reply.trim()) {
      throw new Error("پاسخ متنی از هووشوانا دریافت نشد.");
    }

    if (env.YASHAR_MEMORY) {
      try {
        const history = messages
          .filter(item =>
            ["user", "assistant"].includes(item.role) &&
            typeof item.content === "string"
          )
          .slice(-20);

        await env.YASHAR_MEMORY.put(
          "conversation",
          JSON.stringify(history)
        );
      } catch {
        // خطای حافظه نباید پاسخ چت را متوقف کند
      }
    }

    return json({
      status: "success",
      manager: "YASHAR AI CEO",
      reply
    });
  }

  throw new Error(
    "تعداد مراحل اجرای ابزارها بیش از حد مجاز شد."
  );
}

export default {
  async fetch(request, env) {
    if (request.method === "OPTIONS") {
      return new Response(null, {
        status: 204,
        headers: CORS_HEADERS
      });
    }

    try {
      const url = new URL(request.url);
      const path = url.pathname;

      if (path === "/test") {
        return json({
          status: "online",
          name: "YASHAR AI CEO",
          github: Boolean(env.YASHAR_GITHUB_TOKEN),
          ai: Boolean(env.AI_API_KEY),
          admin: Boolean(env.ADMIN_KEY),
          memory: Boolean(env.YASHAR_MEMORY)
        });
      }

      if (path === "/github/status") {
        if (!requireAdmin(request, env)) {
          return json({
            error: "Unauthorized"
          }, 401);
        }

        const repo = await githubRequest(
          env,
          `/repos/${OWNER}/${REPO}`
        );

        return json({
          status: "connected",
          repository: repo.full_name,
          permissions: repo.permissions
        });
      }

      if (path === "/github/file") {
        if (!requireAdmin(request, env)) {
          return json({
            error: "Unauthorized"
          }, 401);
        }

        const filePath =
          url.searchParams.get("path") || "index.html";

        return json(
          await readFile(env, filePath)
        );
      }

      if (path === "/github/write" && request.method === "POST") {
        if (!requireAdmin(request, env)) {
          return json({
            error: "Unauthorized"
          }, 401);
        }

        const body = await request.json();

        return json(
          await writeFile(
            env,
            body.path,
            body.content,
            body.message
          )
        );
      }

      if (path === "/chat" && request.method === "POST") {
        return await chat(request, env);
      }

      return json({
        error: "Route not found"
      }, 404);

    } catch (error) {
      return json({
        status: "error",
        message: error.message || "Internal error"
      }, 500);
    }
  }
};
