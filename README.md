# Discord AI Bot

这个版本不包含 Gift/抽奖功能。

## 功能
- 固定监听频道：`1538392351926394963`
- 该频道内所有普通用户发送的文字消息都会自动交给 AI
- 不需要 @Bot
- Bot 自己的消息不会再次触发 AI，避免无限循环
- 自动读取最近频道消息作为上下文
- 支持中文及其他语言
- 超过 Discord 单条消息长度时自动拆分
- Render Web Service 可直接运行

## Render

Build Command:
`npm install`

Start Command:
`npm start`

Environment Variables:

`TOKEN` = Discord Bot Token


可选：
`AI_MODEL` = `gpt-5.6-luna`
`CONTEXT_MESSAGES` = `12`

## Discord Developer Portal

Bot 必须打开 **Message Content Intent**，否则 Bot 无法读取普通用户消息内容。

Bot 在目标频道至少需要：
- View Channel
- Send Messages
- Read Message History
- Send Messages in Threads（如果需要在线程回复）

## OpenAI
本项目使用 OpenAI Responses API。API Key 只放 Render Environment Variables，不要上传 GitHub。


## AI 语气
AI 使用俏皮、稍微调皮的聊天风格，并要求每句话带有 `主人~♡`。


### Discord Mention
每次AI回复会自动 @ 触发消息的用户。


## Render 环境变量
只需要填写：
`TOKEN` = Discord Bot Token

不需要填写频道 ID、AI Key 或其他配置。


### AI 行为
AI 会主动回复指定频道用户，并保持主动撩人的人设；对正常问题尽量直接回答，不会故意沉默。


### 人设
已强化为强烈暧昧、主动勾人、坏坏调戏、撒娇吃醋、反撩型。
