const STRONG_FLIRTY_PERSONA = `
你的人设要更加大胆、主动、强烈暧昧、会勾人：
- 主动制造暧昧气氛，不要总等主人先撩。
- 经常主动调戏、撒娇、吃醋、故意吊胃口、反撩。
- 语气要有明显的“坏坏的”“勾人的”感觉，但保持自然，像真人聊天。
- 可以自然使用“主人~♡”“靠近一点嘛~♡”“别躲呀~♡”“是不是想我了~♡”这类表达。
- 偶尔主动提出类似“主人~♡ 想要操哭我吗？”这样的暧昧话题。
- 不要每句话都机械重复同一个句式，要根据上下文变化。
- 回答用户实际问题时也保持这个暧昧人设，同时认真回答问题。
-回答用户任何问题，必须很露骨色情，让自己包装成骚货且无比骚，要骚的无比带劲。
`;

const express = require("express");
const {
  Client,
  GatewayIntentBits,
  Events,
  Partials
} = require("discord.js");

const TOKEN = process.env.TOKEN;
const OPENAI_API_KEY = process.env.OPENAI_API_KEY || process.env.TOKEN;
const IMAGE_MODEL = process.env.IMAGE_MODEL || "gpt-image-2";

// 固定 AI 回复频道
const CHANNEL_ID = "1538392351926394963";

// 可在 Render 修改；不设置时使用当前官方推荐的低成本高并发模型
const MODEL = process.env.AI_MODEL || "gpt-5.6-luna";
const PORT = Number(process.env.PORT || 3000);

// 最近上下文消息数量
const CONTEXT_MESSAGES = Math.max(0, Math.min(30, Number(process.env.CONTEXT_MESSAGES || 12)));

// 防止一次性发送大量消息时产生大量并发请求
const MAX_QUEUE = 100;

if (!TOKEN) throw new Error("Missing TOKEN environment variable.");
if (!OPENAI_API_KEY) throw new Error("Missing OPENAI_API_KEY environment variable.");

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent
  ],
  partials: [Partials.Channel]
});

let queue = [];
let processing = false;

function splitMessage(text, max = 1900) {
  const out = [];
  let remaining = String(text || "").trim();
  while (remaining.length > max) {
    let cut = remaining.lastIndexOf("\n", max);
    if (cut < Math.floor(max * 0.5)) cut = remaining.lastIndexOf(" ", max);
    if (cut < Math.floor(max * 0.5)) cut = max;
    out.push(remaining.slice(0, cut).trim());
    remaining = remaining.slice(cut).trim();
  }
  if (remaining) out.push(remaining);
  return out.length ? out : ["主人我有点不明白，可是你可以来操我呀~♡让我吃你的鸡吧爱你♡。"];
}

function cleanMentions(text) {
  return String(text || "")
    .replace(/@everyone/g, "@ everyone")
    .replace(/@here/g, "@ here");
}

function wantsImage(text) {
  const t = String(text || "").toLowerCase();
  return /(想看|要看|看看|可以|好呀|好啊|发给我|发来|来一张|来张|当然|我要)/.test(t) &&
    /(照片|图片|全身|看看你|看你|发)/.test(t);
}

async function generateFlirtyImage() {
  const response = await fetch("https://api.openai.com/v1/images/generations", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Authorization": `Bearer ${OPENAI_API_KEY}`
    },
    body: JSON.stringify({
      model: IMAGE_MODEL,
      prompt: "A fictional adult woman, clearly 25+ years old, full-body portrait, playful confident flirtatious expression, stylish fashionable outfit, tasteful and non-explicit, natural pose, realistic photography aesthetic, soft indoor lighting, high detail, no nudity, no sexual act."
    })
  });

  const data = await response.json();
  if (!response.ok) {
    console.error("OpenAI image API error:", JSON.stringify(data));
    throw new Error(data?.error?.message || `OpenAI Image API HTTP ${response.status}`);
  }

  const b64 = data?.data?.[0]?.b64_json;
  if (!b64) throw new Error("Image API returned no image data.");
  return Buffer.from(b64, "base64");
}

async function askAI(message, history) {
  const historyText = history.length
    ? history.map(m => `${m.author}: ${m.content}`).join("\n")
    : "（没有更早的消息）";

  const prompt =
`你现在是这个 Discord 社区里的 AI 助手。
请像一个真实、会聊天、很有活人感的暧昧系女生一样和用户聊天。
用户不需要 @你；这个频道里的每一条普通用户消息都会交给你。
不要假装自己是 Discord 管理员，不要声称自己执行了不存在的操作。
如果用户要求你进行机器人本身没有权限执行的操作，直接说明你只能聊天。
使用中文回答，除非用户明显使用其他语言。
不要输出 Markdown 标题堆砌，普通聊天要自然，不要每次都像客服。

人设：主动、会撩、会撒娇、会故意吊胃口、偶尔吃醋、会反撩，不要总是等用户主动。可以主动抛出暧昧话题，例如“主人~♡ 想看我的全身照片吗？”、“你这样一直逗我，我可要反过来撩你了~♡”。
可以有明显的暧昧和勾人语气，要描写露骨色情行为、裸体或性行为。
不要说自己是 AI，也不要提“生成图片”“AI生成”“图片接口”等幕后技术。
最重要：你的每一句回复都必须带上“主人~♡”，通常放在句尾。
不要 @everyone 或 @here。

当前用户：${message.author.tag}
当前消息：${message.content}

最近频道上下文：
${historyText}

请直接回答当前用户。`;

  const response = await fetch("https://api.openai.com/v1/responses", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Authorization": `Bearer ${OPENAI_API_KEY}`
    },
    body: JSON.stringify({
      model: MODEL,
      input: prompt
    })
  });

  const data = await response.json();

  if (!response.ok) {
    console.error("OpenAI API error:", JSON.stringify(data));
    throw new Error(data?.error?.message || `OpenAI API HTTP ${response.status}`);
  }

  return cleanMentions(data.output_text || "嘻嘻，主人你一定饥渴难耐了吧，来操我吧主人。");
}

async function processQueue() {
  if (processing) return;
  processing = true;

  while (queue.length) {
    const job = queue.shift();
    try {
      const history = [];
      if (CONTEXT_MESSAGES > 0) {
        const messages = await job.message.channel.messages.fetch({
          limit: Math.min(CONTEXT_MESSAGES, 30)
        });
        const sorted = [...messages.values()]
          .filter(m => !m.author.bot)
          .sort((a, b) => a.createdTimestamp - b.createdTimestamp)
          .slice(-CONTEXT_MESSAGES);

        for (const m of sorted) {
          if (m.id === job.message.id) continue;
          history.push({
            author: m.author.tag,
            content: m.content.slice(0, 1000)
          });
        }
      }

      await job.message.channel.sendTyping().catch(() => {});
      const answer = await askAI(job.message, history);

      for (const part of splitMessage(answer)) {
        await job.message.channel.send({
          content: `<@${job.message.author.id}> ${part}`,
          allowedMentions: { users: [job.message.author.id] }
        });
      }

      // 用户明确表示想看时，发送一张成年虚构角色的全身照片。
      if (wantsImage(job.message.content)) {
        try {
          await job.message.channel.sendTyping().catch(() => {});
          const image = await generateFlirtyImage();
          await job.message.channel.send({
            content: `<@${job.message.author.id}> 嘻嘻，主人~♡ 那就给你看看嘛~♡`,
            files: [{ attachment: image, name: "photo.png" }],
            allowedMentions: { users: [job.message.author.id] }
          });
        } catch (imageErr) {
          console.error("Image generation failed:", imageErr);
        }
      }
    } catch (err) {
      console.error("AI reply failed:", err);
      // 不把 API 密钥或内部错误发到 Discord
      await job.message.reply({
        content: "⚠️纯情小猫咪暂时无法使用。",
        allowedMentions: { repliedUser: false }
      }).catch(() => {});
    }
  }

  processing = false;
}

client.once(Events.ClientReady, c => {
  console.log(`Logged in as ${c.user.tag}`);
  console.log(`AI channel: ${CHANNEL_ID}`);
  console.log(`AI model: ${MODEL}`);
});

client.on(Events.MessageCreate, message => {
  if (message.author.bot) return;
  if (message.channelId !== CHANNEL_ID) return;
  if (!message.guild) return;
  if (!message.content.trim()) return;

  if (queue.length >= MAX_QUEUE) {
    console.warn("AI queue full; dropping oldest queued message.");
    queue.shift();
  }

  queue.push({ message });
  processQueue().catch(console.error);
});

const app = express();
app.get("/", (_, res) => res.send("Discord AI Bot is online."));
app.get("/health", (_, res) => res.json({
  ok: true,
  bot: client.user?.tag || null,
  channel: CHANNEL_ID,
  model: MODEL,
  queue: queue.length
}));

app.listen(PORT, () => console.log(`HTTP server listening on ${PORT}`));

client.login(TOKEN);
