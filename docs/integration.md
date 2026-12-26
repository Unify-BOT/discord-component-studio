# 作成したメッセージをボットで使う方法


保存した `discord-message.json` を使って、Discordのボットからメッセージを送信する例です。自分が管理するテスト用チャンネルで、送信を許可されたボットを使ってください。

## 準備

1. Node.js 20以上を用意し、保存したJSONファイルと下のコードを同じフォルダに置きます。
2. 実行時の環境変数 `DISCORD_BOT_TOKEN` にボットの認証情報、`DISCORD_CHANNEL_ID` に送信先チャンネルのIDを設定します。
3. コードを `send.mjs` に保存し、`node send.mjs` で実行します。
このツールはトークンを入力・保存・送信しません。ボットの認証情報はリポジトリに含めず、実行環境の環境変数を使用してください。

```js
// Node.js 20+
import { readFileSync } from "node:fs";
const payload = JSON.parse(readFileSync("discord-message.json", "utf8"));
const token = process.env.DISCORD_BOT_TOKEN;
const channelId = process.env.DISCORD_CHANNEL_ID;
if (!token || !/^\d{15,20}$/.test(channelId ?? "")) throw new Error("環境変数を設定してください");
const res = await fetch("https://discord.com/api/v10/channels/" + channelId + "/messages", {
  method: "POST",
  headers: { Authorization: "Bot " + token, "Content-Type": "application/json" },
  body: JSON.stringify(payload),
});
if (!res.ok) throw new Error("Discordへの送信に失敗：" + res.status);
```

識別名（custom_id）を持つボタンは ボット側に対応する操作ハンドラーが必要です。生成するペイロードは `allowed_mentions.parse=[]` とし、メンションによる通知を抑制しています。

