# OGP・サイト内画像の全ページ監査

2026-12-01 JST · Codex-BGS-20261201。基準は [PR #162 のマージコミット](https://github.com/teruluce/disney-bgs/commit/68c2e07f8b45e3cc6c3501afe94cf37bc27bfe29)。

## 集計

- [公開サイトマップ](https://teruluce.github.io/disney-bgs/sitemap.xml) の27正規ページ（トップ・記事24件・固定ページ2件）と、リポジトリの30 HTMLを照合。公開ルートと `index.html` を個別のURLとして実測し、計31 URL。サイトマップに載らない4 URLはトップの別URL、旧ワールドバザールの転送、所有権確認、カード制作テンプレート。
- 指摘18件。共有画像の構図8件、ページの主題を区別しにくい画像の共用2件、OGP寸法の未記載6件、画像の説明不足・誤記2件。複数の指摘が同一ページにあるため、変更対象は13正規ページ。
- 10ページの共有画像を差し替え。新規共有専用画像はJPEG 8点とPNG 2点。既存写真とクレジットは保全し、既存画像の上書きや拡大補間を伴う切り出しはゼロ。既存写真の裁断または縮小、既存図の縮小と余白追加、サイト名の文字組みを使用。サイトで配信する写真のURL、レスポンシブ候補、読み込みの優先度、スタイルは従来どおり。
- 全27正規ページの `og:title`、`twitter:title`、HTMLのtitleと、3種の説明文が一致。 `og:url` とcanonicalはサイトマップの正規URLに一致。 `og:image` と `twitter:image` は同一のHTTPS絶対URLで、 `summary_large_image` を指定。
- 通常のGETと `Twitterbot/1.0` を指定したGETで、全31 URLと元の画像270 URLがHTTP 200。修正後の画像集合は、レスポンシブ候補、先読み画像、OGP画像を含め279 URL（そのうち共有画像26 URL）。両方式のレスポンス本文ハッシュが一致。ホスト直下とサイト配下のrobots.txtはどちらもクロールを許可し、正規ページに画像取得を妨げるヘッダー／meta指定はなかった。SVG 1 URLを除く画像はデコードも確認。追加画像すべてでEXIF／GPSが空。
- Xの旧公式仕様のアーカイブで、大画像カードの目安が2:1、最小300×157、最大4096×4096、5 MB未満、JPEG／PNG／WebP／GIF対応であることを確認。1200×630と2:1の両方で見え方を比較し、上辺まで残したい2点には1200×600を選択。解像度の足りる既存画像は再利用。旧仕様の現行URLは開発者向け総合ページに転送された。 [X公式ドキュメントの保存版](https://web.archive.org/web/20251026234456/https://developer.x.com/en/docs/x-for-websites/cards/overview/summary-card-with-large-image)
- Xの実サービス上の投稿、カード描画とキャッシュは未確認。旧Card Validatorはログインへの転送後にHTTP 403。以下の比較は画像データを使った合成プレビュー。 [X Card Validator](https://cards-dev.twitter.com/validator)

## サイト内の画像

公開・ローカルのChromiumで320／390／768／1440 CSS px、DPR 2。読者向け27ページ×4幅の108条件で、画像を含む折りたたみを開いて各画像までスクロールし、デコード結果、描画サイズ、`object-fit`、`object-position`、`aspect-ratio` と選択された `currentSrc` を記録。92画像要素×4幅を撮影。内訳はトップのヒーロー1点・カード画像21点、記事・プロフィールの画像70点。画像なしのトップカード3件およびテキスト主体の関連記事リンクは、既存の編集設計に沿う。トップのPC用の左寄せは塔を保ち、右端の街灯を一部切る既存構図。縦長の本文写真、人物・キャラクターの顔、地図・図版の読みやすさも比較した。Small World表紙の傾きは紙面の回転指定。元写真の画角に起因する切れは該当ページ行に記録した。

新規共有画像はHTMLヘッダーのOGP／Xだけで参照される。本文の変更はS.E.A.の地図alt 1件。記事本文の表示文、全HTMLのcanonical・構造化データ、既存画像、CSS/JS、サイトマップ、表示日、配信候補を差分で確認。実機とCore Web Vitalsの現地計測は未実施。

## URL別記録

下表は公開URL、変更前と変更後の画像URL、変更後の実ファイルの寸法・形式・容量、通常／Twitterbot User-AgentのGET結果、構図と変更内容を記録したもの。取得結果の確定はPRの公開確認記録を参照。カードなしの3種類の補助URLもHTMLのHTTP 200を確認済み。

| 公開URL | OGP・X画像URL | 寸法・形式・容量 | 画像HTTP 通常 / Bot / Content-Type | 対応 | 構図・変更内容 |
| --- | --- | --- | --- | --- | --- |
| [トップ /](https://teruluce.github.io/disney-bgs/) | [tot-exterior.jpg](https://teruluce.github.io/disney-bgs/tot-exterior.jpg) | 1800×1012 / JPEG / 509,369 B | 200 / 200 / `image/jpeg` | 維持 | ホテルの塔と街灯を保つ。タワー・オブ・テラーはサイトの表紙と同じ題材。 |
| [World%20bazaar.html](https://teruluce.github.io/disney-bgs/World%20bazaar.html) | — | — | — | 対象外 | 移転先へのmeta refreshとcanonicalを確認。共有カードを設定しない既存の転送ページ。 |
| [bgs-americanwaterfront.html](https://teruluce.github.io/disney-bgs/bgs-americanwaterfront.html) | [aw-harbor-og.jpg](https://teruluce.github.io/disney-bgs/aw-harbor-og.jpg) | 1200×630 / JPEG / 142,650 B | 200 / 200 / `image/jpeg` | 維持 | 船の煙突、港の倉庫、通りの灯りを保持。 |
| [bgs-bb.html](https://teruluce.github.io/disney-bgs/bgs-bb.html) | [bb-castle.jpeg](https://teruluce.github.io/disney-bgs/bb-castle.jpeg) 1296×729 → [bb-castle-og.jpg](https://teruluce.github.io/disney-bgs/bb-castle-og.jpg) | 1200×600 / JPEG / 182,796 B | 200 / 200 / `image/jpeg` | 画像差し替え | 城の尖塔の上に余白を取り、城の正面を保持。 |
| [bgs-btm.html](https://teruluce.github.io/disney-bgs/bgs-btm.html) | [btm-exterior.jpeg](https://teruluce.github.io/disney-bgs/btm-exterior.jpeg) | 1397×786 / JPEG / 323,491 B | 200 / 200 / `image/jpeg` | 維持 | 手前の機関車と赤い岩山が残る。上下端には元写真からの構図上の切れがある。 |
| [bgs-electricalparade.html](https://teruluce.github.io/disney-bgs/bgs-electricalparade.html) | [tdl-ep-bluefairy.jpeg](https://teruluce.github.io/disney-bgs/tdl-ep-bluefairy.jpeg) 1012×1349 → [tdl-ep-bluefairy-og.jpg](https://teruluce.github.io/disney-bgs/tdl-ep-bluefairy-og.jpg) | 1012×531 / JPEG / 78,309 B | 200 / 200 / `image/jpeg` | 画像差し替え・寸法追記 | 青いフロートの顔と翼が読める上寄りの裁断。縦長の全景は本文で見られる。 |
| [bgs-fs.html](https://teruluce.github.io/disney-bgs/bgs-fs.html) | [fantasy-springs-rockwork-waterfall.jpeg](https://teruluce.github.io/disney-bgs/fantasy-springs-rockwork-waterfall.jpeg) 1350×1800 → [fantasy-springs-rockwork-waterfall-og.jpg](https://teruluce.github.io/disney-bgs/fantasy-springs-rockwork-waterfall-og.jpg) | 1200×630 / JPEG / 287,620 B | 200 / 200 / `image/jpeg` | 画像差し替え・alt修正 | 岩に刻まれた顔と左の滝を一緒に収める。 |
| [bgs-genesis.html](https://teruluce.github.io/disney-bgs/bgs-genesis.html) | [stories-share-card.png](https://teruluce.github.io/disney-bgs/stories-share-card.png) | 1200×630 / PNG / 25,929 B | 200 / 200 / `image/png` | 維持 | 新聞風の題字が中央に収まる。 |
| [bgs-haunted.html](https://teruluce.github.io/disney-bgs/bgs-haunted.html) | [haunted-exterior.jpg](https://teruluce.github.io/disney-bgs/haunted-exterior.jpg) | 878×494 / JPEG / 115,852 B | 200 / 200 / `image/jpeg` | 維持 | 斜めの構図でも看板と館を識別できる。 |
| [bgs-indy.html](https://teruluce.github.io/disney-bgs/bgs-indy.html) | [indy-temple.jpeg](https://teruluce.github.io/disney-bgs/indy-temple.jpeg) 1800×1012 → [indy-temple-og.jpg](https://teruluce.github.io/disney-bgs/indy-temple-og.jpg) | 1200×600 / JPEG / 267,033 B | 200 / 200 / `image/jpeg` | 画像差し替え | 神殿の頂部と外階段が残るよう、上端から構図を取った。 |
| [bgs-miracosta.html](https://teruluce.github.io/disney-bgs/bgs-miracosta.html) | [miracosta-harbor-night-1280.jpg](https://teruluce.github.io/disney-bgs/miracosta-harbor-night-1280.jpg) | 1280×959 / JPEG / 294,501 B | 200 / 200 / `image/jpeg` | 維持 | 横長化してもホテルの正面と水面の反射が残る。 |
| [bgs-mysterious-island.html](https://teruluce.github.io/disney-bgs/bgs-mysterious-island.html) | [nemo-wireless-plate.png](https://teruluce.github.io/disney-bgs/nemo-wireless-plate.png) 1200×800 → [nemo-wireless-og.png](https://teruluce.github.io/disney-bgs/nemo-wireless-og.png) | 1200×630 / PNG / 350,854 B | 200 / 200 / `image/png` | 画像差し替え | 既存図版を縮小し、紙色の余白で見出し、罫線、図版名を保持。 |
| [bgs-origins.html](https://teruluce.github.io/disney-bgs/bgs-origins.html) | [origins-card.png](https://teruluce.github.io/disney-bgs/origins-card.png) | 1600×900 / PNG / 229,554 B | 200 / 200 / `image/png` | 維持 | 既存専用挿絵の灯台・地球儀・方位記号が残る。2:1では外枠の上下が一部切れる。 |
| [bgs-portdiscovery.html](https://teruluce.github.io/disney-bgs/bgs-portdiscovery.html) | [aquatopia-entrance.jpeg](https://teruluce.github.io/disney-bgs/aquatopia-entrance.jpeg) | 1600×900 / JPEG / 401,905 B | 200 / 200 / `image/jpeg` | 維持 | アクアトピアの管制塔と乗り場、水面を確認。 |
| [bgs-raging.html](https://teruluce.github.io/disney-bgs/bgs-raging.html) | [raging-altar.jpeg](https://teruluce.github.io/disney-bgs/raging-altar.jpeg) | 1350×759 / JPEG / 256,296 B | 200 / 200 / `image/jpeg` | 維持 | 祭壇と炎が残る。上部の柱は元写真の時点で画角外に続く。 |
| [bgs-sea.html](https://teruluce.github.io/disney-bgs/bgs-sea.html) | [tds-map.jpg](https://teruluce.github.io/disney-bgs/tds-map.jpg) 800×450 → [sea-fortress-og.jpg](https://teruluce.github.io/disney-bgs/sea-fortress-og.jpg) | 1200×630 / JPEG / 129,101 B | 200 / 200 / `image/jpeg` | 画像差し替え・寸法追記・本文画像alt修正 | Spatial Epicと重複した地図を、学会拠点の要塞を含む夕景に変更。本文の地図は画像に合うaltに修正。 |
| [bgs-sindbad.html](https://teruluce.github.io/disney-bgs/bgs-sindbad.html) | [arabian-coast-market-street.jpeg](https://teruluce.github.io/disney-bgs/arabian-coast-market-street.jpeg) | 1350×759 / JPEG / 200,557 B | 200 / 200 / `image/jpeg` | 共有画像alt修正 | 市場の路地の光景が残る。撮影対象に沿って画像の説明を修正。 |
| [bgs-sm.html](https://teruluce.github.io/disney-bgs/bgs-sm.html) | [sm-day.jpeg](https://teruluce.github.io/disney-bgs/sm-day.jpeg) | 1350×759 / JPEG / 327,686 B | 200 / 200 / `image/jpeg` | 維持 | 岩山、切り株、滝を識別できる。 |
| [bgs-smallworld.html](https://teruluce.github.io/disney-bgs/bgs-smallworld.html) | [smallworld-exterior-day.jpeg](https://teruluce.github.io/disney-bgs/smallworld-exterior-day.jpeg) 1350×759 → [smallworld-clock-og.jpg](https://teruluce.github.io/disney-bgs/smallworld-clock-og.jpg) | 1200×630 / JPEG / 163,535 B | 200 / 200 / `image/jpeg` | 画像差し替え・寸法追記 | 時計の顔と上側の装飾を保持。 |
| [bgs-soarin.html](https://teruluce.github.io/disney-bgs/bgs-soarin.html) | [soarin-exterior.jpeg](https://teruluce.github.io/disney-bgs/soarin-exterior.jpeg) | 1350×759 / JPEG / 142,544 B | 200 / 200 / `image/jpeg` | 維持 | 美術館のドームと尖塔に余白が残る。 |
| [bgs-spatial-epic.html](https://teruluce.github.io/disney-bgs/bgs-spatial-epic.html) | [tds-map.jpg](https://teruluce.github.io/disney-bgs/tds-map.jpg) | 800×450 / JPEG / 73,174 B | 200 / 200 / `image/jpeg` | 維持 | 8テーマポートのラベルがすべて残る。 |
| [bgs-tdlhistory.html](https://teruluce.github.io/disney-bgs/bgs-tdlhistory.html) | [tdl-entrance-sunset.jpg](https://teruluce.github.io/disney-bgs/tdl-entrance-sunset.jpg) | 1800×1012 / JPEG / 543,505 B | 200 / 200 / `image/jpeg` | 寸法追記 | 入園ゲートとワールドバザールのガラス屋根が残る。 |
| [bgs-tl.html](https://teruluce.github.io/disney-bgs/bgs-tl.html) | [tl-space-day.jpeg](https://teruluce.github.io/disney-bgs/tl-space-day.jpeg) 975×731 → [tl-space-mountain-og.jpg](https://teruluce.github.io/disney-bgs/tl-space-mountain-og.jpg) | 975×512 / JPEG / 118,467 B | 200 / 200 / `image/jpeg` | 画像差し替え | 旧スペース・マウンテンの円錐形の屋根と閉幕時の看板「THE FINAL IGNITION」を残す。 |
| [bgs-tot.html](https://teruluce.github.io/disney-bgs/bgs-tot.html) | [tot-exterior.jpg](https://teruluce.github.io/disney-bgs/tot-exterior.jpg) | 1800×1012 / JPEG / 509,369 B | 200 / 200 / `image/jpeg` | 維持 | ホテルの塔と街灯が収まる。トップと同じ写真は表紙との意図的な共用。 |
| [bgs-worldbazaar.html](https://teruluce.github.io/disney-bgs/bgs-worldbazaar.html) | [world-bazaar-seasonal.jpeg](https://teruluce.github.io/disney-bgs/world-bazaar-seasonal.jpeg) | 1800×1012 / JPEG / 512,794 B | 200 / 200 / `image/jpeg` | 維持 | 季節装飾のツリー上部とガラス屋根を確認。 |
| [cinderella-castle.html](https://teruluce.github.io/disney-bgs/cinderella-castle.html) | [cinderella-castle-sunny.jpg](https://teruluce.github.io/disney-bgs/cinderella-castle-sunny.jpg) 1013×760 → [cinderella-castle-og.jpg](https://teruluce.github.io/disney-bgs/cinderella-castle-og.jpg) | 1200×630 / JPEG / 123,896 B | 200 / 200 / `image/jpeg` | 画像差し替え | 既存の晴天写真を紙色の余白で囲み、尖塔から手前の塔まで元の画角を保つ。 |
| [google08d8e25bd674c0c8.html](https://teruluce.github.io/disney-bgs/google08d8e25bd674c0c8.html) | — | — | — | 対象外 | Googleの所有権確認用ファイル。カードと掲載写真なし。 |
| [index.html](https://teruluce.github.io/disney-bgs/index.html) | [tot-exterior.jpg](https://teruluce.github.io/disney-bgs/tot-exterior.jpg) | 1800×1012 / JPEG / 509,369 B | 200 / 200 / `image/jpeg` | 維持 | トップの別URL。canonicalとog:urlはルート。 |
| [profile.html](https://teruluce.github.io/disney-bgs/profile.html) | [teru-profile-card.jpg](https://teruluce.github.io/disney-bgs/teru-profile-card.jpg) | 1200×630 / JPEG / 75,816 B | 200 / 200 / `image/jpeg` | 寸法追記 | 既存のプロフィール写真と同じ指揮者姿のドナルド。顔と指揮棒を確認。 |
| [scripts/stories-share-card.html](https://teruluce.github.io/disney-bgs/scripts/stories-share-card.html) | — | — | — | 対象外 | noindexの1200×630pxカード制作テンプレート。固定寸法を維持。 |
| [sites.html](https://teruluce.github.io/disney-bgs/sites.html) | [tot-exterior.jpg](https://teruluce.github.io/disney-bgs/tot-exterior.jpg) 1800×1012 → [sites-og.png](https://teruluce.github.io/disney-bgs/sites-og.png) | 1200×630 / PNG / 64,778 B | 200 / 200 / `image/png` | 画像差し替え・寸法追記 | 単一施設の写真を、案内先の二つのサイト名を並べた文字カードに変更。 |

## 修正前後のプレビュー

旧画像と新画像を同じ2:1の枠で比較した。上下端の余裕、顔や尖塔、図版の文字を確認するための画像。

[比較1](comparison-1.jpg) · [比較2](comparison-2.jpg)

| 新規画像 | 元素材と加工 |
| --- | --- |
| `bb-castle-og.jpg` | `bb-castle.jpeg` の上端から裁断し、1200×600に縮小。 |
| `tdl-ep-bluefairy-og.jpg` | `tdl-ep-bluefairy.jpeg` の上から178pxを起点に、1012×531に裁断。 |
| `fantasy-springs-rockwork-waterfall-og.jpg` | `fantasy-springs-rockwork-waterfall.jpeg` の上から235pxを起点に裁断し、1200×630に縮小。 |
| `indy-temple-og.jpg` | `indy-temple.jpeg` の上端から裁断し、1200×600に縮小。 |
| `nemo-wireless-og.png` | 既存の `nemo-wireless-plate.png` 全体を縮小し、紙色の余白に配置。 |
| `sea-fortress-og.jpg` | 運営者提供の既存 `origins-harbor-dusk.jpeg` を、要塞と対岸の地形が入るよう裁断し縮小。 [提供・掲載記録](https://github.com/teruluce/disney-bgs/blob/68c2e07f8b45e3cc6c3501afe94cf37bc27bfe29/docs/AI_WORK_LOG.md#L909-L921) |
| `smallworld-clock-og.jpg` | `smallworld-exterior-day.jpeg` を上端から裁断し、1200×630に縮小。 |
| `tl-space-mountain-og.jpg` | `tl-space-day.jpeg` の上から163pxを起点に、975×512に裁断。 |
| `cinderella-castle-og.jpg` | `cinderella-castle-sunny.jpg` 全体を縮小し、紙色の余白に配置。 |
| `sites-og.png` | 既存のサイト名とサイト案内の配色を使った文字カード。 |
