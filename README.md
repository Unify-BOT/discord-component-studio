# Discordメッセージ作成ツール（Component Studio）

**Discordのお知らせ・ルール・案内などを、画面で確認しながら作れる無料ツールです。**

文章やボタンを自由に組み合わせられます。作成した内容はボットで使えるデータ（JSON形式）として保存できます。登録・ログインは不要です。

**[今すぐ使う（無料）](https://unify-bot.github.io/discord-component-studio/)**

![操作イメージ（編集ブロック・プレビュー・JSON）](docs/editor-guide.svg)

旧版の実画面は [参考画像](docs/screenshot.png) に残しています。最新の表示は公開デモをご確認ください。

## できること

| 構成 | 編集・確認 |
| --- | --- |
| 文章・区切り線 | 見出し、強調、間隔 |
| ボタン行 / ボタン | 最大5個、5種類のスタイル |
| 文章＋ボタン / 囲み枠 | まとめて配置、色の変更 |
| 保存用データ（JSON） | 内容確認・読み込み・保存 |

最大40ブロック・本文4,000文字まで。絵文字や選択メニュー、画像などには未対応です。見本表示は実際のDiscordと異なる場合があります。メッセージを直接送信する機能はありません。

## すぐ試す

1. [ツールを開く](https://unify-bot.github.io/discord-component-studio/) を開くか、ローカルで次を実行。
   ```sh
   python -m http.server 4173 --bind 127.0.0.1
   ```
   ブラウザで http://127.0.0.1:4173 を開きます。
2. ひな形を選び、文章やボタンを追加・並べ替え。
3. 緑色の「検証済み」表示を確認し、保存ボタンを押す。

[ボットで使う方法（開発者向け）](docs/integration.md) · [Discord公式仕様（英語）](https://docs.discord.com/developers/components/reference)

## 開発・検証

```sh
npm run check
npm test
```

依存パッケージなし（Node.js 20+でテスト）。GitHub Pagesのルートを公開するだけで動作します。下書きは端末内に保存し、入力時の描画はフレーム単位でまとめます。MITライセンス（自由に利用・改変可能）。Discord公式製品ではありません。

任意の実ブラウザ回帰・負荷計測：Python 版 Playwright（開発時のみ）を用意して `python scripts/browser_check.py` を実行できます。