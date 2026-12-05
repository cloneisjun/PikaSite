# 印西市データセンター候補地：消防・危険物の一次スクリーニング

取得日：**2026-12-05（日本時間）**。対象は定置用蓄電池・UPS、内燃機関式非常用発電設備、変電設備及び発電機燃料。法的適合性の最終判断や消防との協議済みを意味しない。

**管轄は印西地区消防組合消防本部。** 設備・建築について予防課建築設備係、燃料・電解液の危険物について同課危険物係に事前相談する。蓄電池条例改正の問い合わせ先として指導調査係も公表されている。[^jurisdiction][^authority][^offices][^duties][^local-notice]

**重要な切り分け：蓄電池の設置基準は「10 kWh」と条件付きの「20 kWh」、設置届出は「20 kWh超」。燃料のリットル数による危険物規制は別判定。** 屋外設備の建築物からの原則3 m、燃料タンクと内燃機関の原則2 m、危険物タンクの保有空地・保安距離・敷地境界距離を一つの距離にまとめてはならない。[^battery-scope][^battery-notify][^battery-outdoor][^generator-tank][^fuel-quantity][^tank-open-space][^tank-boundary]

## 1. 調査の範囲と版

- 使用した根拠は消防組合の公式サイト、総務省消防庁、e-Gov法令検索のみ。検索結果の要約や民間解説を根拠にしていない。
- 消防組合の公式トップページから現行例規集へのリンクを追跡した。現行掲載版の表示は**「内容現在 令和8年4月23日」**。旧 `reiki_int/` ではなく、現行掲載の `R8.7.21reiki_int/` の条例・施行規則を採用した。掲載基準日より後の未収録改正の有無は **not confirmed**。[^version]
- 国の法令本文はe-Gov公式APIのHTMLダウンロードを `asof=2026-12-05` で取得した。通常の法令ページはJavaScriptの表示用HTMLだけだったため、本文を含む公式ダウンロードを保存した。JSON内の各資料URLは実際に取得したURL。
- 引用は短い原文抜粋。HTML/PDFの改行・組版上の空白のみ読みやすく整理した。数字の表記は引用元のまま。PDFページ番号はダウンロードファイル先頭からのページ数。
- 依拠資料のPDF/HTMLはすべて `docs/` 直下に保存した。末尾JSONの `sources` は正確なURL、資料名、取得日、保存ファイルを記録する。ダウンロードした資料・埋込スクリプトは実行していない。

## 2. 管轄・相談窓口

| 用途 | 公表されている窓口 | 公表電話 | 根拠 |
|---|---|---|---|
| 建築同意、消防用設備、設備配置の相談 | 印西地区消防組合消防本部 予防課 建築設備係 | 0476-46-9974 | 公式「消防庁舎の所在地及び電話番号」予防課欄。組織規則第11条の事務分掌も確認。[^offices][^duties] |
| 発電機燃料、タンク、蓄電池電解液の危険物判定 | 印西地区消防組合消防本部 予防課 危険物係 | 0476-46-9976 | 同ページ予防課欄。組織規則第11条「危険物の規制に関すること」。[^offices][^duties] |
| 蓄電池条例改正・予防運用の確認 | 印西地区消防組合消防本部 予防課 指導調査係 | 0476-46-9971 | 同ページ予防課欄及び公式蓄電池改正案内の「問合せ先」。[^offices][^local-notice] |

届出の条文上の宛先は**消防署長**。具体的な消防署の管轄区域は設置条例第3条・別表で定められているが、候補地の町字・地番が与えられていないため、この案件の提出先消防署は **not confirmed**。本部予防課への相談で住所に対応する提出先と受付方法を確認する。[^authority][^battery-notify][^equipment-deadline]

## 3. 国の法的根拠と条例（例）

| 根拠 | この調査での位置付け |
|---|---|
| 消防法第9条 | 火災の発生のおそれのある設備の位置・構造・管理は、政令の基準に従う市町村条例で定める。[^law-equipment] |
| 消防法施行令第5条・第5条の4 | 対象火気設備等の条例制定基準、消防長・消防署長が安全性を認める場合の特例の枠組み。[^national-order] |
| 対象火気設備等の位置、構造及び管理並びに対象火気器具等の取扱いに関する条例の制定に関する基準を定める省令 | **現行第3条第18号**が蓄電池設備の対象定義。第14条第5号が屋外筐体の雨水対策、第16条第4号が屋外の原則3 mと例外。2023年改正通知では蓄電池の号番号が「第17号」だったので、現行番号と混同しない。[^national-battery] |
| 消防法第9条の4 | 指定数量未満の危険物の貯蔵・取扱い及び場所の技術基準は市町村条例。[^law-small] |
| 消防法第10条・第11条 | 指定数量以上の危険物は製造所・貯蔵所・取扱所の規制、設置・変更許可、使用前の完成検査。単なる設備設置届とは異なる。[^law-permit] |
| 危険物の規制に関する政令第1条の11・別表第3、第11～13条、第19条 | 指定数量、屋外・屋内・地下タンク貯蔵所及び一般取扱所の基準。[^fuel-quantity][^tank-open-space][^tank-indoor][^tank-underground][^general-handling] |
| 危険物の規制に関する規則第15条、第22条の2の3、第28条の57 | 屋外タンク空地、高引火点危険物、ボイラー等で消費する一般取扱所の条件付き特例。[^tank-relaxation][^high-flash][^generator-general] |
| 消防法施行規則第12条第1項第4号 | **消防用設備等の非常電源として使う場合**の自家発電・蓄電池設備等の別基準。一般のIT用UPSに当然に同じ数値を適用する根拠ではない。[^fire-power] |
| 消防庁「火災予防条例（例）」第11～13条・第44条 | 国のモデル。印西に直接適用する条例そのものではない。2026年1月1日版と印西現行条例を照合した。モデルでも蓄電池の10/20 kWh区分、屋外3 m、20 kWh超の届出を確認できる。[^model] |

### 蓄電池の最近の改正

**2024年1月1日施行の見直し**：従前のAh・セルによる区分からkWhへ変更し、電池種別・安全性に対応。国の改正省令は令和5年総務省令第48号、出火・延焼防止の告示は令和5年消防庁告示第7号。印西の令和5年条例第11号も同日施行。[^revision][^local-transitional]

**出火防止と延焼防止は別要件**。告示第2はJIS C 8715-2、JIS C 63115-2又は同等以上の出火防止措置。告示第3は第2を満たした上で、JIS C 4411-1、JIS C 4412、JIS C 4441又は同等以上の延焼防止措置。出火防止適合だけで屋外3 mを免除とはしない。[^battery-notice]

**2025年12月23日の追加例示**：消防予第558号で、出火防止の同等以上の標準規格の例にUL1973、延焼防止の例にUL9540が追加された。メーカー等の所定の方法による適合確認も認める旨が記載されている。ただし、個別製品の適合及び印西での証明資料の受理は **not confirmed**。[^ul-update]

**2025年7月30日の消防用非常電源関係改正**：消防予第333号は、リチウムイオン蓄電池も常用・非常用兼用電源として設置できるようになったことを記載。消防用非常負荷の電力量を常時確保すること等の条件を、IT負荷との共用時に確認する。[^power-update]

**2026年の検討・改正案を施行済みと扱わない**：6月29日の消防庁検討会資料は、データセンターのUL9540A試験と危険物数量の合算除外を検討事項として記載。UL9540とUL9540Aを同じものとして扱わない。この調査ではUL9540Aによる合算除外の最終運用通知及び印西での適用は **not confirmed**。11月6日のリチウムイオン蓄電池に係る屋内貯蔵所スプリンクラー見直し資料は意見公募の改正案であり、12月7日が募集期限。施行済みの設計条件には採用しない。[^dc-review][^draft]

## 4. 定置用蓄電池・UPS

### 4.1 設置基準の対象と届出の対象

| 蓄電池容量 | 印西条例第13条の設備基準 | 条例第44条第13号の設置届出 |
|---|---|---|
| 10 kWh以下 | 第13条の定義から除外 | 不要 |
| 10 kWh超～20 kWh以下、告示第2の出火防止措置に適合 | 第13条の定義から除外 | 不要 |
| 10 kWh超～20 kWh以下、上記の出火防止適合がない | 第13条の対象 | 不要 |
| 20 kWh超 | 第13条の対象 | 必要 |

表の根拠は条例第13条第1項及び第44条第13号。**「届出不要＝設置基準も適用なし」ではない。** また、この除外は第13条の対象定義についてであり、危険物・消防用非常電源等の別規制を免除する意味ではない。[^battery-scope][^battery-notify][^law-permit][^fire-power]

届出対象の設置・変更は、施行規則第5条第1項第2号の**変電設備等設置（変更）届出書・別記第4号様式**によって、**工事開始の7日前**まで。[^equipment-deadline]

### 4.2 配置・構造・管理

| 項目 | 確認結果 |
|---|---|
| 耐震・電槽 | 第13条第1項：容易に転倒・亀裂・破損しない構造。開放形鉛蓄電池の電槽は耐酸性の床又は台。[^battery-structure] |
| 屋内 | 第13条第2項が第11条第1項第1号、第3～6号、第9号等を準用。浸水のおそれのない位置、原則として不燃材料の壁・柱・床・天井及び窓・出入口の防火戸による室、屋外へ通じる有効な換気、標識・立入管理・点検等。認められたキュービクル式や防火上支障のない措置について例外がある。[^battery-indoor] |
| 一般の換気・点検・整備スペース | 第11条第1項第3号の2を屋内・屋外蓄電池へ準用し、「換気、点検及び整備に支障のない距離」を要求。**一般のUPSの前面・側面・背面すべてに適用する一律の数値は not confirmed**。0.6 mや1 mを自動入力しない。[^maintenance] |
| 屋外の建築物からの離隔 | 第13条第3項：**原則3 m以上**。告示第3の延焼防止措置に適合するもの、消防署長が認めるキュービクル式、柱上・道路上の電気事業者用を除外。不燃材料で造る又は覆う**開口部のない外壁に面する場合**にも例外。[^battery-outdoor] |
| 屋外の雨水・管理 | 第13条第4項により第11条の2第1項第4号の筐体の雨水等浸入防止措置等を準用。単に「屋外用」と称することと条文適合の確認は分ける。[^battery-rain] |
| 複数台接続のkWh判定単位 | 消防予第332号別紙3・参考では、電池及びその他の機器が一つの箱に収納され、告示第3に適合する場合は箱ごとの蓄電池設備該当性判断を示す。**ラック・モジュール・コンテナのどれを一設備とするか、当該計画に適用できるかは not confirmed**。台数分割のみで20 kWh以下扱いにしない。[^battery-grouping] |
| 既設の経過措置 | 印西の令和5年条例第11号附則第2～4項は、2024年1月1日時点の既設・工事中設備や、新たに該当する一定期間内設置の設備に対象条項限定の経過措置を設ける。**新設データセンター全体を免除する規定ではない**。設置日・工事開始・変更内容ごとに相談する。[^local-transitional] |

### 4.3 消防用非常電源として使う場合だけの数値

消防法施行規則第12条第1項第4号ハ(ハ)の**キュービクル式以外の蓄電池設備**については、室の壁から**0.1 m以上**、同室の設備相互**0.6 m以上**（架台等により高さ**1.6 mを超える場合は1.0 m以上**）、同室の充電装置を収納した鋼製箱の前面**1 m以上**の規定がある。これは屋内消火栓設備の非常電源の規定であり、他の消防用設備への準用関係及び計画の消防用非常電源への該当性を確認する。**一般IT用UPSの一律離隔値として流用しない。**[^fire-battery-clearance]

## 5. 非常用発電設備・変電設備

| 対象・項目 | 確認結果 |
|---|---|
| 固定式内燃機関発電設備の届出 | 条例第44条第12号：固定して用いるものを届出対象とし、第12条第4項の小出力・気体燃料等の条件付き設備を除く。**固定式ディーゼル発電機の届出について出力下限は条文に記載されていない**。変電設備の50 kW基準を流用しない。[^generator-notify] |
| 発電設備の基本構造 | 第12条第1項：容易に点検できる位置、防振措置、排気筒の防火上有効な構造、発電機・燃料タンク等の固定。屋内・屋外の準用基準も確認する。[^generator-structure] |
| 屋外発電機の建築物からの距離 | 第12条第3項が第11条第2項を準用し、**原則3 m以上**。消防署長が認めるキュービクル式、開口部のない不燃外壁に面する場合等の扱いを確認する。ディーゼル機は第12条第4項の「気体燃料」特例を前提にしない。[^generator-outdoor] |
| 燃料タンクと内燃機関 | 第12条第2・3項が第3条第1項第17号ウを「たき口」→「内燃機関」と読み替えて準用。**2 m以上の水平距離又は防火上有効な遮へい**。油温が著しく上昇するおそれのないタンクにはただし書があるが、個別機器への適用は **not confirmed**。[^generator-tank] |
| 消防用非常電源としての発電機 | 消防法施行規則第12条第1項第4号ロ(ハ)の非キュービクル式は、装置周囲**0.6 m以上**、燃料タンクと原動機は予熱方式**2 m以上**・その他**0.6 m以上**（遮へい例外）、独立した操作盤箱の前面**1 m以上**。**この0.6 mを印西条例の2 mの代わりと自動判定しない**。それぞれの規定の適用・ただし書を確認する。[^fire-generator-clearance] |
| 変電設備の設備基準 | 第11条は全出力**20 kW以下**等を定義から除外。対象設備は不燃区画、換気、保守距離等の基準。屋外は第2項の原則**3 m以上**と例外。[^transformer-scope] |
| 変電設備の届出 | 第44条第9号：**高圧又は特別高圧かつ全出力50 kW超**。50 kW以下を除く。20 kWの設備基準対象と50 kWの届出対象は別。条文単位は**kW**であり、kVAへの換算係数は **not confirmed**。[^transformer-notify] |
| 設置・変更届の時期 | 発電・変電・蓄電池の対象設備は、同じ別記第4号様式で**工事開始の7日前**。危険物許可・完成検査等を代替しない。[^equipment-deadline][^law-permit] |

## 6. 発電機燃料の危険物区分・指定数量

### 6.1 軽油・灯油・重油

**以下のリットル数は「非水溶性液体」の法分類に該当する燃料についての値**。採用する製品の類別・品名・水溶性・引火点は **not confirmed**。製品資料・試験資料を持参して確認し、「重油」という商品名だけで高引火点危険物の特例を採用しない。法律は第二石油類の例に灯油・軽油、第三石油類の例に重油を明記する。[^fuel-class][^fuel-quantity][^high-flash]

| 燃料 | 法律上の該当分類 | 指定数量D | 印西の少量危険物の数量帯（単独・非住宅） |
|---|---|---:|---:|
| 軽油（diesel fuel） | 第4類・第2石油類・非水溶性液体の場合 | 1,000 L | 200 L以上～1,000 L未満 |
| 灯油（kerosene） | 第4類・第2石油類・非水溶性液体の場合 | 1,000 L | 200 L以上～1,000 L未満 |
| 重油（heavy oil） | 第4類・第3石油類・非水溶性液体の場合 | 2,000 L | 400 L以上～2,000 L未満 |

分類根拠：消防法別表第1備考第14・15号。指定数量根拠：危険物政令第1条の11・別表第3。少量の下限は印西条例第31条・第46条の**D/5**を上の指定数量に適用した算出値で、別の独立した指定数量ではない。[^fuel-class][^fuel-quantity][^small-scope]

第二石油類は引火点**21℃以上70℃未満**、第三石油類は**70℃以上200℃未満**の定義。政令の高引火点危険物は**100℃以上**なので、第三石油類すべてが高引火点危険物というわけではない。[^fuel-class][^high-flash]

### 6.2 少量危険物・指定数量以上の手続

| 数量・項目 | 規制・確認事項 |
|---|---|
| 指定数量未満全般 | 条例第30条の火気、整理清掃、漏れ・あふれ・飛散防止、容器・転倒防止等。D/5未満でも無規制ではない。[^small-general] |
| D/5以上～D未満 | 第31条～第31条の8の位置・構造・設備・取扱い基準及び第46条の事前届出。データセンターに個人住居のD/2例外は使わない。[^small-scope] |
| 少量危険物の届出期限 | 施行規則第8条第1項：別記第13号様式の少量危険物・指定可燃物貯蔵等届出書で、**貯蔵・取扱開始の7日前まで**。廃止は同条第2項による別記第14号様式で**廃止の日から7日以内**。[^small-deadline] |
| 指定数量以上 | 消防法第10・11条による危険物施設としての設置・変更許可、完成検査後の使用。タンクを小分けにすれば届出のみになるとは判断しない。[^law-permit] |
| 複数の危険物 | 同一場所では **R = Σ(各危険物量 / 各指定数量)** を判定。法第10条第2項はR≥1を指定数量以上扱い。印西条例第32条のD/5を分母とする式はR≥0.2に相当する。**「同一の場所」の範囲、主タンク・デイタンク・配管・電解液の計上は not confirmed**。[^aggregation] |
| タンクの漏出・耐震・配管 | 少量の地上タンクは条例第31条の4第2項第2号・第8～10号等による固定、直近開閉弁、配管損傷防止、漏出時の流出防止措置。検査方法・申請は条例第47条、施行規則第9条も確認する。[^small-tank] |

## 7. 燃料タンクの離隔距離

**タンク貯蔵所の基準と、発電機の一般取扱所に組み込まれたタンクの基準は同じと決めつけない。** 危険物政令第19条、規則第28条の57等の適用区分・特例を先に確認する。[^general-handling][^generator-general]

### 7.1 少量危険物（指定数量未満）

| 条件 | 印西条例で確認できる数値・条件 |
|---|---|
| 屋外・タンク又は金属製容器、D/2以上～D未満 | 第31条の3第2項第1号・表：周囲に**1 m以上の空地**又は防火上有効な塀。[^small-outdoor] |
| 屋外・その他の容器、D/5以上～D/2未満 | 同表：**1 m以上**。[^small-outdoor] |
| 屋外・その他の容器、D/2以上～D未満 | 同表：**2 m以上**。[^small-outdoor] |
| 開口部のない防火構造の壁又は不燃材料の壁に面する部分 | 第31条の3第2項第1号ただし書による例外。塀・壁の高さや配置の適合は個別確認。[^small-outdoor] |
| タンク・金属製容器、D/5以上～D/2未満 | 上記の表にはこの数量帯の一律の空地幅の数値が示されていない。**別途運用による数値は not confirmed**。「0 m」「他の基準なし」とは記録しない。[^small-outdoor] |
| 少量の屋内タンク・地下タンク | 第31条の3の2、第31条の4、第31条の5に各基準があるが、下記の許可対象タンクの0.5 m等をそのまま少量タンクへ適用する根拠は **not confirmed**。[^small-indoor-underground] |

### 7.2 指定数量以上の屋外タンク貯蔵所

**保有空地（周囲の空地の幅）**：危険物政令第11条第1項第2号の標準値。[^tank-open-space]

| 指定数量の倍数R | 空地の幅 |
|---|---:|
| R≤500 | 3 m以上 |
| 500<R≤1,000 | 5 m以上 |
| 1,000<R≤2,000 | 9 m以上 |
| 2,000<R≤3,000 | 12 m以上 |
| 3,000<R≤4,000 | 15 m以上 |
| R>4,000 | 最大直径（横型は横の長さ）又は高さの大きい方以上、かつ15 m以上 |

これは建築物からの一律3 mではない。隣接タンクの空地減少や耐火塀・散水設備等による条件付き特例は危険物規則第15条。引火点70℃以上の第4類タンクを同一敷地で他のタンクに隣接させる場合の特例は、表の空地幅の**2/3以上、かつ3 m以上**等の条件がある。**塀を設ければ自動的に0 mになるわけではない**。[^tank-relaxation]

**敷地境界線からタンク側板まで**：政令第11条第1項第1号の2・表の第2区分（同表第1区分の石油コンビナート事業所等に該当しないタンク）では、d＝水平断面の最大直径（横型は横の長さ）、h＝タンク高さとして以下。[^tank-boundary]

| 引火点 | 境界線から側板まで |
|---|---:|
| 21℃未満 | max(1.8d, h)以上 |
| 21℃以上70℃未満 | max(1.6d, h)以上 |
| 70℃以上 | max(d, h)以上 |

石油コンビナート事業所等・1,000 kL以上に関する同表第1区分には別の最低距離がある。候補地・事業所がどの区分かは **not confirmed**。距離短縮のただし書には安全性の認定が必要。[^tank-boundary]

**保安距離（周囲の保安対象物件まで）**：第11条第1項第1号が第9条第1項第1号を参照する。別敷地の住居**10 m以上**、省令で定める学校・病院等**30 m以上**、同号の指定文化財建造物等**50 m以上**。学校・病院等の具体的対象は危険物規則第11条。敷地境界距離や保有空地とは別に確認する。[^tank-safety]

**重油の高引火点特例**：高引火点危険物のみを100℃未満で貯蔵・取扱いし、規則第22条の2の3第3項の全基準を満たす場合の特例では、R≤2,000の空地3 m以上、2,000<R≤4,000は5 m以上、R>4,000はmax(d,h)/3以上かつ5 m以上。保安距離等も別の特例基準に置き換わる。**重油の名称だけでは採用不可、計画への適用は not confirmed**。[^high-flash]

### 7.3 屋内・地下タンク及び一般取扱所

| 施設区分 | 国の基準として確認できる値 |
|---|---|
| 屋内タンク貯蔵所 | 政令第12条第1項第2号：タンクと専用室壁、同室のタンク相互は**0.5 m以上**。同条第2項の対象にもこの号を準用。[^tank-indoor] |
| 地下タンク貯蔵所・タンク室方式 | 政令第13条第1項第2号：室内側との間隔**0.1 m以上**・乾燥砂充填。第3号：頂部は地盤面下**0.6 m以上**。第4号：隣接タンク相互**1 m以上**、容量総和が指定数量の**100倍以下なら0.5 m以上**。同条第2・3項の構造方式による準用・例外を確認する。[^tank-underground] |
| 燃料を消費する一般取扱所 | 規則第28条の57第3項は指定数量倍数**10未満**等の条件下で設備周囲**3 m以上**の空地を規定し、開口部を制限した耐火壁・柱の場合に例外。第4項は屋上設置等の別条件。**発電機の貯蔵量だけで適用区分・取扱数量を決定しない**。[^generator-general] |

## 8. 蓄電池の電解液と発電機燃料の合算

蓄電池設備のkWh判定と、内部電解液の危険物指定数量判定は別。消防庁の2026年データセンター資料は、電解液が第4類第2石油類等に該当する場合があり、大量取扱いでは危険物施設の安全対策が求められると説明する。**電池仕様なしに電解液リットル数や危険物区分は計算しない**。[^electrolyte]

消防危第200号（2024年7月2日）の別添は条件付きの取扱いを示す。以下は**国の運用通知の確認結果であり、この計画における印西の承認・適用はすべて not confirmed**。[^lithium-operation]

| 国の運用 | 条件・注意 |
|---|---|
| 耐火性収納箱等ごとの危険物数量判定 | 第2中1：別紙1に適合する耐火性収納箱・筐体、箱等内の危険物総量が指定数量未満、標識・掲示板に加え蓄電池収納表示等の条件で箱等ごとの倍数を合算しない運用。第1の対象電池の適合も必要。 |
| 発電機とキュービクル式蓄電池の合算除外 | 第2中2：外箱は鋼板厚1.6 mm以上又は同等以上の耐火性。各設備の危険物総量はそれぞれ指定数量未満、表示、最小限開口部の防火措置等が必要。複数蓄電池は原則として危険物量を合算し、耐火性筐体の場合に別の取扱いがある。 |
| 設備相互の離隔・空地の例外 | 第2中3、第3中1は上記条件を満たす設備相互の距離・空地を不要とする運用を示す。**発電機と燃料タンクの距離、建築物からの距離、点検距離を一括免除する根拠ではない**。 |

## 9. 事前協議で確定する事項

以下は調査結果から作成した**確認リスト**で、各項目の新たな法定提出義務を断定するものではない。数値を確定できない場合、スクリーニングツールでは `not confirmed` を維持する。

| 確認項目 | 持参・提示する内容 | 根拠となる確認済み論点 |
|---|---|---|
| 提出先・管轄消防署、受付方法 | 候補地の町字・地番、用途、平面・配置図 | 消防署管轄区域、条例の届出宛先。[^authority][^equipment-deadline] |
| 蓄電池の一設備の範囲・容量 | 電池種類、定格kWh、単電池・モジュール・ラック・コンテナの構成と接続図 | 10/20 kWh区分、箱ごとの条件付き判定。[^battery-scope][^battery-grouping] |
| 出火防止・延焼防止の別々の適合 | 規格版、試験・適合資料、筐体の板厚・開口・雨水対策 | 告示第2・第3、UL1973/UL9540追加例示、屋外3 m例外。[^battery-notice][^ul-update][^battery-outdoor][^battery-rain] |
| 一般UPSか消防用非常電源か | IT負荷・消防負荷一覧、回路切離し、必要容量の確保、保守時の電源計画 | 消防法施行規則第12条、消防予第333号。[^fire-power][^fire-battery-clearance][^power-update] |
| 発電機・変電設備届の該当性 | 固定の有無、燃料、出力、受電電圧、設備配置、工事開始日 | 固定発電機、50 kW超の高圧・特別高圧変電、7日前。[^generator-notify][^transformer-notify][^equipment-deadline] |
| 燃料・電解液の分類と数量 | 製品資料、引火点・水溶性、各タンク容量と最大貯蔵量、デイタンク、配管、補給・運転計画、電解液量 | 指定数量、少量危険物、同一場所の合算。[^fuel-class][^fuel-quantity][^aggregation][^electrolyte] |
| 危険物施設の許可単位・取扱数量 | 主タンクと発電機の系統、日常・試験・非常運転時の取扱い、各区画 | 屋外/屋内/地下タンク貯蔵所か一般取扱所か、許可・完成検査。[^law-permit][^general-handling][^generator-general] |
| 離隔・保有空地・保安距離・境界距離 | タンク寸法・高さ、各建物の構造と開口、住居・学校等、敷地境界、塀・防油堤・消防活動空間 | 少量/許可対象の別、屋外タンクの三種類の距離、室内・地下の距離。[^small-outdoor][^tank-open-space][^tank-boundary][^tank-safety][^tank-indoor][^tank-underground] |
| 特例・既設経過措置の適用 | 設置・工事日、機器変更、個別安全性の根拠、必要な特例申請 | 条例第17条の3・第34条の3、施行規則第3条、令和5年条例第11号附則。[^special-application][^local-transitional] |
| リチウムイオン数量合算除外、最新運用 | 消防危第200号の対象適合・筐体試験、各設備の危険物量、最新通知の適用確認 | 条件付き国通知とUL9540Aの検討。[^lithium-operation][^dc-review] |
| 届出・検査の工程 | 設備工事、燃料貯蔵開始、危険物許可・完成検査、タンク検査、使用開始を別工程で提示 | 設備工事7日前、少量危険物開始7日前、条例第43条の防火対象物使用開始7日前等。[^equipment-deadline][^small-deadline][^small-tank][^building-start][^law-permit] |

**未確認事項**：候補地担当消防署、個別製品の危険物分類・電解液量、設備の容量集計単位、一般UPSの一律保守離隔値、kWとkVAの扱い、当該計画の「同一の場所」と危険物取扱数量、タンク・一般取扱所の許可単位、個別特例の受理・承認、2026年のUL9540A最終運用、掲載基準日後の印西条例改正の有無は **not confirmed**。協議結果のない条件付き免除を「適合」と表示しない。

## 10. 引用・根拠台帳

各注記に、**正確なURL、資料名、条項/節、短い日本語原文、取得日、保存先**を示す。

[^jurisdiction]: 「印西地区消防組合規約」第2・3条。URL: https://fire-inzaichiku.eco.coocan.jp/R8.7.21reiki_int/reiki_honbun/w294RG00000001.html 。引用：「組合は、印西市及び白井市」「消防に関する事務」「を共同で処理する。」取得日：2026-12-05。保存：`docs/inzai_fire_union_charter_current.html`。
[^authority]: 「印西地区消防組合消防本部及び消防署の設置等に関する条例」第2条第1号、第3条・別表。URL: https://fire-inzaichiku.eco.coocan.jp/R8.7.21reiki_int/reiki_honbun/w294RG00000016.html 。引用：「名称　印西地区消防組合消防本部」「消防署の名称・位置並びに管轄区域は、別表のとおりとする。」取得日：2026-12-05。保存：`docs/inzai_fire_union_headquarters_station_ordinance.html`。
[^offices]: 「消防庁舎の所在地及び電話番号」予防課欄（条番号なし）。URL: https://fire-inzaichiku.eco.coocan.jp/chousyatel.html 。引用：「建築設備係　　０４７６－４６－９９７４」「危険物係　　　 ０４７６－４６－９９７６」「指導調査係　　０４７６－４６－９９７１」。取得日：2026-12-05。保存：`docs/inzai_fire_union_contacts.html`。
[^duties]: 「印西地区消防組合消防本部の組織に関する規則」第10条第1項第2号、第11条・表、予防課建築設備係第1・2号、危険物係第1号。URL: https://fire-inzaichiku.eco.coocan.jp/R8.7.21reiki_int/reiki_honbun/w294RG00000017.html 。引用：「予防課　指導調査係　建築設備係　危険物係」「建築物の許可等の同意に関すること。」「消防用設備等の設置指導及び検査に関すること。」「危険物の規制に関すること。」取得日：2026-12-05。保存：`docs/inzai_fire_union_headquarters_organization_rules.html`。
[^local-notice]: 「火災予防条例の一部を改正します」p.1「施行日」、p.2「問合せ先」。URL: https://fire-inzaichiku.eco.coocan.jp/yobou/r5.10.11.tikudentisekoumae.pdf 。引用：「【施行日】令和６年１月１日」「問合せ先 印西地区消防組合消防本部 予防課 指導調査係 ０４７６－４６－９９７１」。取得日：2026-12-05。保存：`docs/inzai_2023_battery_amendment_notice.pdf`。
[^version]: 「印西地区消防組合 例規集」メニュー・掲載基準日（条番号なし）。URL: https://fire-inzaichiku.eco.coocan.jp/R8.7.21reiki_int/reiki_menu.html 。引用：「（内容現在 令和8年4月23日）」。取得日：2026-12-05。保存：`docs/inzai_fire_union_reiki_current_menu.html`。現行メニューへの公式リンク元： https://fire-inzaichiku.eco.coocan.jp/ 、資料名「印西地区消防組合公式ホームページ」、節「例規集」、引用「例規集」。同日取得、保存：`docs/inzai_fire_union_home.html`。
[^law-equipment]: 「消防法」（昭和二十三年法律第百八十六号）第9条。URL: https://laws.e-gov.go.jp/api/2/law_file/html/323AC1000000186?asof=2026-12-05 。引用：「政令で定める基準に従い市町村条例でこれを定める。」取得日：2026-12-05。保存：`docs/egov_fire_service_act_20261205.html`。
[^national-order]: 「消防法施行令」（昭和三十六年政令第三十七号）第5条第1項、第5条の4。URL: https://laws.e-gov.go.jp/api/2/law_file/html/336CO0000000037?asof=2026-12-05 。引用：「法第九条の規定に基づく条例の制定に関する基準」「同等以上の安全性を確保することができると認めるとき」。取得日：2026-12-05。保存：`docs/egov_fire_service_enforcement_order_20261205.html`。
[^national-battery]: 「対象火気設備等の位置、構造及び管理並びに対象火気器具等の取扱いに関する条例の制定に関する基準を定める省令」（平成十四年総務省令第二十四号）現行第3条第18号、第14条第5号、第16条第4号。URL: https://laws.e-gov.go.jp/api/2/law_file/html/414M60000008024?asof=2026-12-05 。引用：「蓄電池容量が十キロワット時以下のもの及び蓄電池容量が十キロワット時を超え二十キロワット時以下のものであって出火防止措置が講じられたものとして消防庁長官が定めるものを除く。」「その筐体は雨水等の浸入防止の措置が講じられたものとすること。」「建築物から三メートル以上の距離を保つこと。」取得日：2026-12-05。保存：`docs/egov_fire_equipment_standards_20261205.html`。旧号番号は下記「revision」注の第二1に「第３条第17号」と記載。
[^law-small]: 「消防法」第9条の4第1・2項。URL: https://laws.e-gov.go.jp/api/2/law_file/html/323AC1000000186?asof=2026-12-05 。引用：「指定数量」「未満の危険物」「貯蔵及び取扱いの技術上の基準は、市町村条例でこれを定める。」「場所の位置、構造及び設備の技術上の基準」。取得日：2026-12-05。保存：`docs/egov_fire_service_act_20261205.html`。
[^law-permit]: 「消防法」第10条第1・4項、第11条第1・5項。URL: https://laws.e-gov.go.jp/api/2/law_file/html/323AC1000000186?asof=2026-12-05 。引用：「指定数量以上の危険物は、貯蔵所」「以外の場所でこれを貯蔵し」「てはならない。」「許可を受けなければならない。」「完成検査を受け」「適合していると認められた後でなければ、これを使用してはならない。」取得日：2026-12-05。保存：`docs/egov_fire_service_act_20261205.html`。
[^fire-power]: 「消防法施行規則」（昭和三十六年自治省令第六号）第12条第1項第4号。URL: https://laws.e-gov.go.jp/api/2/law_file/html/336M50000008006?asof=2026-12-05 。引用：「屋内消火栓設備の非常電源は、非常電源専用受電設備、自家発電設備、蓄電池設備又は燃料電池設備」。取得日：2026-12-05。保存：`docs/egov_fire_service_enforcement_rules_20261205.html`。
[^model]: 「火災予防条例（例）」（昭和36年11月22日自消甲予発第73号、2026年1月1日版）第13条第1・3項（p.11）、第44条第13号（p.31）。URL: https://www.fdma.go.jp/laws/laws/items/20260101_joureirei.pdf 。引用：「蓄電池容量が10キロワット時以下のもの及び蓄電池容量が10キロワット時を超え20キロワット時以下」「建築物から３メートル以上の距離」「十三 蓄電池設備（蓄電池容量が20キロワット時以下のものを除く。）」取得日：2026-12-05。保存：`docs/fdma_model_fire_prevention_ordinance_20260101.pdf`。
[^revision]: 「消防法施行規則及び対象火気設備等の位置、構造及び管理並びに対象火気器具等の取扱いに関する条例の制定に関する基準を定める省令の一部を改正する省令等の公布等について」（消防予第306号、2023-05-31）第二1・5、第五1、第六1・2、p.1・3～5。URL: https://www.fdma.go.jp/laws/tutatsu/items/230531_yobou_306.pdf 。引用：「令和５年総務省令第48号」「蓄電池容量（キロワット時）を用いて区分する」「令和６年１月１日から施行」「蓄電池容量が20キロワット時以下の蓄電池設備を除く」。取得日：2026-12-05。保存：`docs/fdma_20230531_306_battery_national_standards.pdf`。
[^battery-notice]: 「蓄電池設備の出火防止措置及び延焼防止措置に関する基準」（令和5年消防庁告示第7号、公布資料の別紙4、PDF p.24～25）第2第1・2号、第3第1～3号。URL: https://www.fdma.go.jp/pressrelease/houdou/items/230531_yobou.pdf 。引用：「ＪＩＳ」「Ｃ八七一五－二」「ＪＩＳＣ六三一一五－二」「第二に定めるもので、かつ」「ＪＩＳＣ四四一一－一」「ＪＩＳＣ四四一二」「ＪＩＳＣ四四四一」。取得日：2026-12-05。保存：`docs/fdma_20230531_battery_ordinance_and_notice_promulgation.pdf`。
[^ul-update]: 「蓄電池設備の出火防止措置及び延焼防止措置に関する基準における標準規格の例の追加について（通知）」（消防予第558号、2025-12-23）記1・2（p.1）、記3（p.2）。URL: https://www.fdma.go.jp/laws/tutatsu/items/251223_yobou_1.pdf 。引用：「ＵＬ1973」「ＵＬ9540」「メーカーや輸入代理店等が自ら所定の方法により確認したものでも差し支えないこと。」取得日：2026-12-05。保存：`docs/fdma_20251223_558_battery_standards.pdf`。
[^power-update]: 「『自家発電設備、蓄電池設備及び燃料電池設備に係る技術基準の運用について（通知）』の一部改正について」（消防予第333号、2025-07-30）本文（p.1）、別添1第4・5（p.3～4）。URL: https://www.fdma.go.jp/laws/tutatsu/items/250730_yobou_03.pdf 。引用：「リチウムイオン蓄電池設備についても常用・非常用兼用の電源として設置することができる」「非常用負荷に用いるために必要な電力量を常時確保しておかなければならない」。取得日：2026-12-05。保存：`docs/fdma_20250730_333_emergency_power_standards.pdf`。
[^dc-review]: 「データセンターにおけるリチウムイオン蓄電池設備に係る消防法令上の取扱いについて」（令和8年度GX新技術等に係る危険物規制に関する検討会第1回、2026-06-29、資料1-3）「令和８年度の検討事項等について」（PDF p.9）。URL: https://www.fdma.go.jp/singi_kento/kento/2026/06/29/items/06_shiryou1-3.pdf 。引用：「UL9540Aの各試験区分」「耐⽕性収納箱等の防⽕性能との⽐較・検討を⾏う。」取得日：2026-12-05。保存：`docs/fdma_20260629_data_center_battery_review.pdf`。
[^draft]: 「危険物の規制に関する規則の一部を改正する省令（案）等に対する意見公募」（2026-11-06）1(2)、3、5（p.1）、別紙2第1(2)（p.7）。URL: https://www.fdma.go.jp/pressrelease/houdou/items/20261106_kiho.pdf 。引用：「リチウムイオン蓄電池に係る屋内貯蔵所のスプリンクラー設備の見直し」「令和８年12月７日（月）」「意見公募の結果を踏まえ、当該省令等を公布する予定です。」取得日：2026-12-05。保存：`docs/fdma_20261106_battery_hazardous_rules_draft.pdf`。
[^battery-scope]: 「印西地区消防組合火災予防条例」（昭和48年条例第3号）第13条第1項。URL: https://fire-inzaichiku.eco.coocan.jp/R8.7.21reiki_int/reiki_honbun/w294RG00000072.html 。引用：「蓄電池容量が10キロワット時以下のもの及び蓄電池容量が10キロワット時を超え20キロワット時以下のものであって」「第2に定めるものを除く。以下同じ。」取得日：2026-12-05。保存：`docs/inzai_fire_prevention_ordinance_current.html`。
[^battery-notify]: 「印西地区消防組合火災予防条例」第44条本文・第13号。URL: https://fire-inzaichiku.eco.coocan.jp/R8.7.21reiki_int/reiki_honbun/w294RG00000072.html 。引用：「あらかじめ、その旨を消防署長に届け出なければならない。」「蓄電池容量が20キロワット時以下のものを除く。」取得日：2026-12-05。保存：`docs/inzai_fire_prevention_ordinance_current.html`。
[^equipment-deadline]: 「印西地区消防組合火災予防条例施行規則」第5条第1項第2号、別記第4号様式。URL: https://fire-inzaichiku.eco.coocan.jp/R8.7.21reiki_int/reiki_honbun/w294RG00000073.html 。引用：「条例第44条第9号から第13号まで」「変電設備等設置」「届出書」「別記第4号様式」「工事開始の7日前」。取得日：2026-12-05。保存：`docs/inzai_fire_prevention_rules_current.html`。
[^battery-structure]: 「印西地区消防組合火災予防条例」第13条第1項。URL: https://fire-inzaichiku.eco.coocan.jp/R8.7.21reiki_int/reiki_honbun/w294RG00000072.html 。引用：「地震等により容易に転倒し、亀裂し、又は破損しない構造」「開放形鉛蓄電池」「耐酸性の床上又は台上」。取得日：2026-12-05。保存：`docs/inzai_fire_prevention_ordinance_current.html`。
[^battery-indoor]: 「印西地区消防組合火災予防条例」第13条第2項、第11条第1項第1・3～6・9号。URL: https://fire-inzaichiku.eco.coocan.jp/R8.7.21reiki_int/reiki_honbun/w294RG00000072.html 。引用：「水が浸入し、又は浸透するおそれのない位置」「不燃材料で造った壁、柱、床及び天井」「窓及び出入口に防火戸」「屋外に通ずる有効な換気設備」。取得日：2026-12-05。保存：`docs/inzai_fire_prevention_ordinance_current.html`。
[^maintenance]: 「印西地区消防組合火災予防条例」第11条第1項第3号の2、第13条第2・4項。URL: https://fire-inzaichiku.eco.coocan.jp/R8.7.21reiki_int/reiki_honbun/w294RG00000072.html 。引用：「建築物等の部分との間に換気、点検及び整備に支障のない距離を保つこと。」取得日：2026-12-05。保存：`docs/inzai_fire_prevention_ordinance_current.html`。
[^battery-outdoor]: 「印西地区消防組合火災予防条例」第13条第3項。URL: https://fire-inzaichiku.eco.coocan.jp/R8.7.21reiki_int/reiki_honbun/w294RG00000072.html 。引用：「建築物から3メートル以上の距離」「蓄電池設備の出火防止措置及び延焼防止措置に関する基準第3に定めるもの」「消防署長が火災予防上支障がないと認める構造」「開口部のないものに面するときは、この限りでない。」取得日：2026-12-05。保存：`docs/inzai_fire_prevention_ordinance_current.html`。
[^battery-rain]: 「印西地区消防組合火災予防条例」第13条第4項、第11条の2第1項第4号。URL: https://fire-inzaichiku.eco.coocan.jp/R8.7.21reiki_int/reiki_honbun/w294RG00000072.html 。引用：「その筐体は雨水等の浸入防止の措置を講ずること。」取得日：2026-12-05。保存：`docs/inzai_fire_prevention_ordinance_current.html`。
[^battery-grouping]: 「改正火災予防条例（例）の運用等について（通知）」（消防予第332号、2023-05-31）記3(2)、別紙3・参考（p.10～11）。URL: https://www.fdma.go.jp/laws/tutatsu/items/3d9170d6f53881e638afae8b22f52dd70746c9fe.pdf 。引用：「蓄電池及びその他の機器が１の箱に収納されたもの」「第３に定めるものであるときは、当該箱ごとに」「蓄電池設備」「への該当が判断される」。取得日：2026-12-05。保存：`docs/fdma_20230531_332_model_battery_amendment.pdf`。
[^local-transitional]: 「印西地区消防組合火災予防条例」附則（令和5年条例第11号）第1～4項。URL: https://fire-inzaichiku.eco.coocan.jp/R8.7.21reiki_int/reiki_honbun/w294RG00000072.html 。引用：「令和6年1月1日から施行」「なお従前の例による。」「新たに該当することとなるもの」「2年を経過する日までの間に設置されたもの」。取得日：2026-12-05。保存：`docs/inzai_fire_prevention_ordinance_current.html`。
[^fire-battery-clearance]: 「消防法施行規則」第12条第1項第4号ハ(ハ)(1)・(2)・(5)。URL: https://laws.e-gov.go.jp/api/2/law_file/html/336M50000008006?asof=2026-12-05 。引用：「設置する室の壁から〇・一メートル以上」「〇・六メートル（架台等を設けることによりそれらの高さが一・六メートルを超える場合にあつては、一・〇メートル）以上」「当該箱の前面に一メートル以上」。取得日：2026-12-05。保存：`docs/egov_fire_service_enforcement_rules_20261205.html`。
[^generator-notify]: 「印西地区消防組合火災予防条例」第44条第12号、第12条第4項。URL: https://fire-inzaichiku.eco.coocan.jp/R8.7.21reiki_int/reiki_honbun/w294RG00000072.html 。引用：「内燃機関を原動力とする発電設備のうち、固定して用いるもの」「第12条第4項に定めるものを除く。」「気体燃料を使用するピストン式内燃機関」「出力10キロワット未満」。取得日：2026-12-05。保存：`docs/inzai_fire_prevention_ordinance_current.html`。
[^generator-structure]: 「印西地区消防組合火災予防条例」第12条第1項第1～4号。URL: https://fire-inzaichiku.eco.coocan.jp/R8.7.21reiki_int/reiki_honbun/w294RG00000072.html 。引用：「容易に点検することができる位置」「防振のための措置」「排気筒は、防火上有効な構造」「発電機、燃料タンクその他の機器は、堅固に」。取得日：2026-12-05。保存：`docs/inzai_fire_prevention_ordinance_current.html`。
[^generator-outdoor]: 「印西地区消防組合火災予防条例」第12条第3項、第11条第2項。URL: https://fire-inzaichiku.eco.coocan.jp/R8.7.21reiki_int/reiki_honbun/w294RG00000072.html 。引用：「屋外に設ける内燃機関を原動力とする発電設備」「第2項」「の規定を準用する。」「建築物から3メートル以上の距離」。取得日：2026-12-05。保存：`docs/inzai_fire_prevention_ordinance_current.html`。
[^generator-tank]: 「印西地区消防組合火災予防条例」第12条第2・3項、第3条第1項第17号ウ。URL: https://fire-inzaichiku.eco.coocan.jp/R8.7.21reiki_int/reiki_honbun/w294RG00000072.html 。引用：「たき口」「内燃機関」「と読み替える」「2メートル以上の水平距離を保つか、又は防火上有効な」「油温が著しく上昇するおそれのない燃料タンク」。取得日：2026-12-05。保存：`docs/inzai_fire_prevention_ordinance_current.html`。
[^fire-generator-clearance]: 「消防法施行規則」第12条第1項第4号ロ(ハ)(1)～(3)。URL: https://laws.e-gov.go.jp/api/2/law_file/html/336M50000008006?asof=2026-12-05 。引用：「周囲には、〇・六メートル以上」「予熱する方式の原動機にあつては二メートル以上、その他の方式の原動機にあつては〇・六メートル以上」「当該箱の前面に一メートル以上」。取得日：2026-12-05。保存：`docs/egov_fire_service_enforcement_rules_20261205.html`。
[^transformer-scope]: 「印西地区消防組合火災予防条例」第11条第1・2項。URL: https://fire-inzaichiku.eco.coocan.jp/R8.7.21reiki_int/reiki_honbun/w294RG00000072.html 。引用：「全出力20キロワット以下のもの及び」「に掲げるものを除く。」「建築物から3メートル以上の距離」。取得日：2026-12-05。保存：`docs/inzai_fire_prevention_ordinance_current.html`。
[^transformer-notify]: 「印西地区消防組合火災予防条例」第44条第9号。URL: https://fire-inzaichiku.eco.coocan.jp/R8.7.21reiki_int/reiki_honbun/w294RG00000072.html 。引用：「高圧又は特別高圧の変電設備」「全出力50キロワット以下のものを除く。」取得日：2026-12-05。保存：`docs/inzai_fire_prevention_ordinance_current.html`。
[^fuel-class]: 「消防法」別表第1備考第14・15号。URL: https://laws.e-gov.go.jp/api/2/law_file/html/323AC1000000186?asof=2026-12-05 。引用：「第二石油類とは、灯油、軽油その他一気圧において引火点が二一度以上七〇度未満」「第三石油類とは、重油、クレオソート油その他一気圧において引火点が七〇度以上二〇〇度未満」。取得日：2026-12-05。保存：`docs/egov_fire_service_act_20261205.html`。
[^fuel-quantity]: 「危険物の規制に関する政令」（昭和三十四年政令第三百六号）第1条の11・別表第3、第4類第2・3石油類・非水溶性液体欄。URL: https://laws.e-gov.go.jp/api/2/law_file/html/334CO0000000306?asof=2026-12-05 。引用：「指定数量欄に定める数量とする。」「第二石油類」「非水溶性液体」「一、〇〇〇」「第三石油類」「二、〇〇〇」。単位欄「リットル」。取得日：2026-12-05。保存：`docs/egov_hazardous_materials_order_20261205.html`。
[^small-scope]: 「印西地区消防組合火災予防条例」第31条、第46条第1項。URL: https://fire-inzaichiku.eco.coocan.jp/R8.7.21reiki_int/reiki_honbun/w294RG00000072.html 。引用：「指定数量の5分の1以上指定数量未満」「個人の住居で貯蔵し、又は取り扱う場合にあっては、指定数量の2分の1以上」「あらかじめ、その旨を消防署長に届け出なければならない。」取得日：2026-12-05。保存：`docs/inzai_fire_prevention_ordinance_current.html`。
[^small-general]: 「印西地区消防組合火災予防条例」第30条第1～6号。URL: https://fire-inzaichiku.eco.coocan.jp/R8.7.21reiki_int/reiki_honbun/w294RG00000072.html 。引用：「未満の危険物の貯蔵及び取扱い」「みだりに火気を使用しないこと。」「漏れ、あふれ、又は飛散しないように必要な措置」。取得日：2026-12-05。保存：`docs/inzai_fire_prevention_ordinance_current.html`。
[^small-deadline]: 「印西地区消防組合火災予防条例施行規則」第8条第1・2項、別記第13・14号様式。URL: https://fire-inzaichiku.eco.coocan.jp/R8.7.21reiki_int/reiki_honbun/w294RG00000073.html 。引用：「少量危険物・指定可燃物貯蔵等届出書」「貯蔵し、又は取り扱おうとする日の7日前まで」「廃止の日から7日以内」。取得日：2026-12-05。保存：`docs/inzai_fire_prevention_rules_current.html`。
[^aggregation]: 「消防法」第10条第2項。URL: https://laws.e-gov.go.jp/api/2/law_file/html/323AC1000000186?asof=2026-12-05 。引用：「同一の場所」「それぞれの危険物の数量を当該危険物の指定数量で除し、その商の和が一以上」。及び「印西地区消防組合火災予防条例」第32条。URL: https://fire-inzaichiku.eco.coocan.jp/R8.7.21reiki_int/reiki_honbun/w294RG00000072.html 。引用：「指定数量の5分の1の数量で除し、その商の和が1以上」。取得日：いずれも2026-12-05。保存：`docs/egov_fire_service_act_20261205.html`、`docs/inzai_fire_prevention_ordinance_current.html`。
[^small-tank]: 「印西地区消防組合火災予防条例」第31条の4第2項第2・8～10号、第47条。URL: https://fire-inzaichiku.eco.coocan.jp/R8.7.21reiki_int/reiki_honbun/w294RG00000072.html 。引用：「タンク直近の容易に操作できる位置に開閉弁」「その流出を防止するための有効な措置」「申出により」「水張検査又は水圧検査を行うことができる。」及び「印西地区消防組合火災予防条例施行規則」第9条。URL: https://fire-inzaichiku.eco.coocan.jp/R8.7.21reiki_int/reiki_honbun/w294RG00000073.html 。引用：「水張検査又は水圧検査の申請等」。取得日：いずれも2026-12-05。保存：`docs/inzai_fire_prevention_ordinance_current.html`、`docs/inzai_fire_prevention_rules_current.html`。
[^small-outdoor]: 「印西地区消防組合火災予防条例」第31条の3第2項第1号・表・ただし書。URL: https://fire-inzaichiku.eco.coocan.jp/R8.7.21reiki_int/reiki_honbun/w294RG00000072.html 。引用：「空地を保有するか、又は防火上有効な塀を設けること。」「タンク又は金属製容器」「指定数量の2分の1以上指定数量未満」「1メートル以上」「その他の場合」「2メートル以上」「開口部のない防火構造」「の壁又は不燃材料で造った壁に面するとき」。取得日：2026-12-05。保存：`docs/inzai_fire_prevention_ordinance_current.html`。
[^small-indoor-underground]: 「印西地区消防組合火災予防条例」第31条の3の2、第31条の4・第31条の5。URL: https://fire-inzaichiku.eco.coocan.jp/R8.7.21reiki_int/reiki_honbun/w294RG00000072.html 。引用：「屋内において貯蔵し、又は取り扱う場所」「地盤面下に設けられたコンクリート造等のタンク室」「当該タンクの容量を超えてはならない。」取得日：2026-12-05。保存：`docs/inzai_fire_prevention_ordinance_current.html`。
[^tank-open-space]: 「危険物の規制に関する政令」第11条第1項第2号・表。URL: https://laws.e-gov.go.jp/api/2/law_file/html/334CO0000000306?asof=2026-12-05 。引用：「指定数量の倍数が五百以下」「三メートル以上」「五メートル以上」「九メートル以上」「十二メートル以上」「十五メートル以上」「指定数量の倍数が四千を超える」「十五メートル未満であつてはならない。」取得日：2026-12-05。保存：`docs/egov_hazardous_materials_order_20261205.html`。
[^tank-boundary]: 「危険物の規制に関する政令」第11条第1項第1号の2・表第1・2区分。URL: https://laws.e-gov.go.jp/api/2/law_file/html/334CO0000000306?asof=2026-12-05 。引用：「敷地の境界線から」「側板までの間」「二十一度以上七十度未満」「直径等の数値に一・六を乗じて得た数値」「当該高さの数値」「七十度以上」「二十一度未満」「一・八」「市町村長等が安全であると認めたとき」。取得日：2026-12-05。保存：`docs/egov_hazardous_materials_order_20261205.html`。
[^tank-safety]: 「危険物の規制に関する政令」第11条第1項第1号、第9条第1項第1号イ～ハ。URL: https://laws.e-gov.go.jp/api/2/law_file/html/334CO0000000306?asof=2026-12-05 。引用：「住居の用に供するもの」「十メートル以上」「学校、病院、劇場その他多数の人を収容する施設」「三十メートル以上」「五十メートル以上」。及び「危険物の規制に関する規則」第11条。URL: https://laws.e-gov.go.jp/api/2/law_file/html/334M50000002055?asof=2026-12-05 。引用：「総務省令で定める学校、病院、劇場その他多数の人を収容する施設」。取得日：いずれも2026-12-05。保存：`docs/egov_hazardous_materials_order_20261205.html`、`docs/egov_hazardous_materials_rules_20261205.html`。
[^tank-relaxation]: 「危険物の規制に関する規則」（昭和三十四年総理府令第五十五号）第15条第1～3項、第2項第1号。URL: https://laws.e-gov.go.jp/api/2/law_file/html/334M50000002055?asof=2026-12-05 。引用：「屋外タンク貯蔵所の空地の特例」「引火点が七十度以上の第四類の危険物」「空地の幅の三分の二を下回らず、かつ、三メートルを下回らないこと。」「告示で定める要件を満たすとき」。取得日：2026-12-05。保存：`docs/egov_hazardous_materials_rules_20261205.html`。
[^high-flash]: 「危険物の規制に関する政令」第9条第2項。URL: https://laws.e-gov.go.jp/api/2/law_file/html/334CO0000000306?asof=2026-12-05 。引用：「引火点が百度以上の第四類の危険物」及び「危険物の規制に関する規則」第22条の2の3第1・3項第1・2号。URL: https://laws.e-gov.go.jp/api/2/law_file/html/334M50000002055?asof=2026-12-05 。引用：「高引火点危険物のみを百度未満の温度で貯蔵し、又は取り扱うもの」「指定数量の倍数が二千以下」「三メートル以上」「二千を超え四千以下」「五メートル以上」「大きいものの三分の一」「五メートル未満であつてはならない。」取得日：いずれも2026-12-05。保存：`docs/egov_hazardous_materials_order_20261205.html`、`docs/egov_hazardous_materials_rules_20261205.html`。
[^tank-indoor]: 「危険物の規制に関する政令」第12条第1項第2号、第2項。URL: https://laws.e-gov.go.jp/api/2/law_file/html/334CO0000000306?asof=2026-12-05 。引用：「屋内貯蔵タンクとタンク専用室の壁との間」「タンクの相互間に、〇・五メートル以上の間隔を保つこと。」取得日：2026-12-05。保存：`docs/egov_hazardous_materials_order_20261205.html`。
[^tank-underground]: 「危険物の規制に関する政令」第13条第1項第2～4号、第2・3項。URL: https://laws.e-gov.go.jp/api/2/law_file/html/334CO0000000306?asof=2026-12-05 。引用：「〇・一メートル以上の間隔」「〇・六メートル以上地盤面から下」「一メートル（当該二以上の地下貯蔵タンクの容量の総和が指定数量の百倍以下であるときは、〇・五メートル）以上」。取得日：2026-12-05。保存：`docs/egov_hazardous_materials_order_20261205.html`。
[^general-handling]: 「危険物の規制に関する政令」第19条第1項・第2項第3号。URL: https://laws.e-gov.go.jp/api/2/law_file/html/334CO0000000306?asof=2026-12-05 。引用：「第九条第一項の規定は、一般取扱所の位置、構造及び設備の技術上の基準について準用する。」「危険物を消費するボイラー又はバーナー以外では危険物を取り扱わない一般取扱所その他これに類する一般取扱所」。取得日：2026-12-05。保存：`docs/egov_hazardous_materials_order_20261205.html`。
[^generator-general]: 「危険物の規制に関する規則」第28条の57第2～4項、第3項第1号。URL: https://laws.e-gov.go.jp/api/2/law_file/html/334M50000002055?asof=2026-12-05 。引用：「指定数量の倍数が十未満のものに限る。」「当該設備の周囲に幅三メートル以上の空地」「壁」「及び柱が耐火構造である場合」「タンクは、その容量の総計を指定数量未満」。取得日：2026-12-05。保存：`docs/egov_hazardous_materials_rules_20261205.html`。
[^electrolyte]: 「データセンターにおけるリチウムイオン蓄電池設備に係る消防法令上の取扱いについて」（2026-06-29、資料1-3）「リチウムイオン蓄電池の危険物保安に係る基準の概要」（PDF p.3）。URL: https://www.fdma.go.jp/singi_kento/kento/2026/06/29/items/06_shiryou1-3.pdf 。引用：「内部の電解液が消防法上の危険物」「に該当する場合がある。」「データセンター等で」。取得日：2026-12-05。保存：`docs/fdma_20260629_data_center_battery_review.pdf`。
[^lithium-operation]: 「『リチウムイオン蓄電池の貯蔵及び取扱いに係る運用について』の全部改正について」（消防危第200号、2024-07-02）別添第1、第2中1・2・3、第3中1（PDF p.2～5）。URL: https://www.fdma.go.jp/singi_kento/kento/2026/06/29/items/08_sankoushiryou1-2.pdf 。引用：「耐火性収納箱等内の危険物の総量が指定数量未満」「厚さ1.6㎜以上の鋼板」「それぞれ指定数量未満」「指定数量の倍数を合算しないこととして差し支えないこと。」「相互間の距離は不要であること。」取得日：2026-12-05。保存：`docs/fdma_lithium_battery_hazardous_handling_notice.pdf`。
[^special-application]: 「印西地区消防組合火災予防条例」第17条の3・第34条の3。URL: https://fire-inzaichiku.eco.coocan.jp/R8.7.21reiki_int/reiki_honbun/w294RG00000072.html 。引用：「火災予防上支障がないと認めるとき」「適用しない。」及び「印西地区消防組合火災予防条例施行規則」第3条第1・2項。URL: https://fire-inzaichiku.eco.coocan.jp/R8.7.21reiki_int/reiki_honbun/w294RG00000073.html 。引用：「基準の特例適用申請書」「消防長又は消防署長に申請しなければならない。」「内容を審査の上」。取得日：いずれも2026-12-05。保存：`docs/inzai_fire_prevention_ordinance_current.html`、`docs/inzai_fire_prevention_rules_current.html`。
[^building-start]: 「印西地区消防組合火災予防条例」第43条。URL: https://fire-inzaichiku.eco.coocan.jp/R8.7.21reiki_int/reiki_honbun/w294RG00000072.html 。引用：「使用開始の日の7日前までに、その旨を消防署長に届け出なければならない。」取得日：2026-12-05。保存：`docs/inzai_fire_prevention_ordinance_current.html`。同条に防火対象物の範囲・除外があるため、計画の用途判定を要する。

## 機械可読データ

`rules[].source[].document_id` と `offices[].source[].document_id` は `sources` の同名キーを参照する。参照先に正確なURL・資料名・取得日・ダウンロード保存先があり、参照元に条項・引用がある。`not confirmed` は数値ゼロや免除を意味しない。

```json
{
  "municipality": "千葉県印西市",
  "topic": "データセンターの消防・蓄電池・発電機・変電設備・燃料危険物",
  "retrieved_on": "2026-12-05",
  "local_published_law_asof": "2026-04-23",
  "sources": {
    "union_charter": {
      "title": "印西地区消防組合規約",
      "url": "https://fire-inzaichiku.eco.coocan.jp/R8.7.21reiki_int/reiki_honbun/w294RG00000001.html",
      "retrieved_on": "2026-12-05",
      "downloaded_file": "docs/inzai_fire_union_charter_current.html"
    },
    "authority_ordinance": {
      "title": "印西地区消防組合消防本部及び消防署の設置等に関する条例",
      "url": "https://fire-inzaichiku.eco.coocan.jp/R8.7.21reiki_int/reiki_honbun/w294RG00000016.html",
      "retrieved_on": "2026-12-05",
      "downloaded_file": "docs/inzai_fire_union_headquarters_station_ordinance.html"
    },
    "contacts": {
      "title": "消防庁舎の所在地及び電話番号",
      "url": "https://fire-inzaichiku.eco.coocan.jp/chousyatel.html",
      "retrieved_on": "2026-12-05",
      "downloaded_file": "docs/inzai_fire_union_contacts.html"
    },
    "organization": {
      "title": "印西地区消防組合消防本部の組織に関する規則",
      "url": "https://fire-inzaichiku.eco.coocan.jp/R8.7.21reiki_int/reiki_honbun/w294RG00000017.html",
      "retrieved_on": "2026-12-05",
      "downloaded_file": "docs/inzai_fire_union_headquarters_organization_rules.html"
    },
    "local_home": {
      "title": "印西地区消防組合公式ホームページ",
      "url": "https://fire-inzaichiku.eco.coocan.jp/",
      "retrieved_on": "2026-12-05",
      "downloaded_file": "docs/inzai_fire_union_home.html"
    },
    "local_reiki_menu": {
      "title": "印西地区消防組合 例規集",
      "url": "https://fire-inzaichiku.eco.coocan.jp/R8.7.21reiki_int/reiki_menu.html",
      "retrieved_on": "2026-12-05",
      "downloaded_file": "docs/inzai_fire_union_reiki_current_menu.html"
    },
    "local_ordinance": {
      "title": "印西地区消防組合火災予防条例（昭和48年条例第3号）",
      "url": "https://fire-inzaichiku.eco.coocan.jp/R8.7.21reiki_int/reiki_honbun/w294RG00000072.html",
      "retrieved_on": "2026-12-05",
      "downloaded_file": "docs/inzai_fire_prevention_ordinance_current.html"
    },
    "local_rules": {
      "title": "印西地区消防組合火災予防条例施行規則",
      "url": "https://fire-inzaichiku.eco.coocan.jp/R8.7.21reiki_int/reiki_honbun/w294RG00000073.html",
      "retrieved_on": "2026-12-05",
      "downloaded_file": "docs/inzai_fire_prevention_rules_current.html"
    },
    "local_battery_notice": {
      "title": "火災予防条例の一部を改正します",
      "url": "https://fire-inzaichiku.eco.coocan.jp/yobou/r5.10.11.tikudentisekoumae.pdf",
      "retrieved_on": "2026-12-05",
      "downloaded_file": "docs/inzai_2023_battery_amendment_notice.pdf"
    },
    "fire_service_act": {
      "title": "消防法（昭和二十三年法律第百八十六号）",
      "url": "https://laws.e-gov.go.jp/api/2/law_file/html/323AC1000000186?asof=2026-12-05",
      "retrieved_on": "2026-12-05",
      "downloaded_file": "docs/egov_fire_service_act_20261205.html"
    },
    "fire_service_order": {
      "title": "消防法施行令（昭和三十六年政令第三十七号）",
      "url": "https://laws.e-gov.go.jp/api/2/law_file/html/336CO0000000037?asof=2026-12-05",
      "retrieved_on": "2026-12-05",
      "downloaded_file": "docs/egov_fire_service_enforcement_order_20261205.html"
    },
    "equipment_standards": {
      "title": "対象火気設備等の位置、構造及び管理並びに対象火気器具等の取扱いに関する条例の制定に関する基準を定める省令（平成十四年総務省令第二十四号）",
      "url": "https://laws.e-gov.go.jp/api/2/law_file/html/414M60000008024?asof=2026-12-05",
      "retrieved_on": "2026-12-05",
      "downloaded_file": "docs/egov_fire_equipment_standards_20261205.html"
    },
    "hazardous_order": {
      "title": "危険物の規制に関する政令（昭和三十四年政令第三百六号）",
      "url": "https://laws.e-gov.go.jp/api/2/law_file/html/334CO0000000306?asof=2026-12-05",
      "retrieved_on": "2026-12-05",
      "downloaded_file": "docs/egov_hazardous_materials_order_20261205.html"
    },
    "hazardous_rules": {
      "title": "危険物の規制に関する規則（昭和三十四年総理府令第五十五号）",
      "url": "https://laws.e-gov.go.jp/api/2/law_file/html/334M50000002055?asof=2026-12-05",
      "retrieved_on": "2026-12-05",
      "downloaded_file": "docs/egov_hazardous_materials_rules_20261205.html"
    },
    "fire_service_rules": {
      "title": "消防法施行規則（昭和三十六年自治省令第六号）",
      "url": "https://laws.e-gov.go.jp/api/2/law_file/html/336M50000008006?asof=2026-12-05",
      "retrieved_on": "2026-12-05",
      "downloaded_file": "docs/egov_fire_service_enforcement_rules_20261205.html"
    },
    "model_ordinance": {
      "title": "火災予防条例（例）（2026年1月1日版）",
      "url": "https://www.fdma.go.jp/laws/laws/items/20260101_joureirei.pdf",
      "retrieved_on": "2026-12-05",
      "downloaded_file": "docs/fdma_model_fire_prevention_ordinance_20260101.pdf"
    },
    "fdma_306": {
      "title": "消防法施行規則及び対象火気設備等の位置、構造及び管理並びに対象火気器具等の取扱いに関する条例の制定に関する基準を定める省令の一部を改正する省令等の公布等について（消防予第306号）",
      "url": "https://www.fdma.go.jp/laws/tutatsu/items/230531_yobou_306.pdf",
      "retrieved_on": "2026-12-05",
      "downloaded_file": "docs/fdma_20230531_306_battery_national_standards.pdf"
    },
    "fdma_332": {
      "title": "改正火災予防条例（例）の運用等について（通知）（消防予第332号）",
      "url": "https://www.fdma.go.jp/laws/tutatsu/items/3d9170d6f53881e638afae8b22f52dd70746c9fe.pdf",
      "retrieved_on": "2026-12-05",
      "downloaded_file": "docs/fdma_20230531_332_model_battery_amendment.pdf"
    },
    "battery_safety_notice": {
      "title": "蓄電池設備の出火防止措置及び延焼防止措置に関する基準（令和5年消防庁告示第7号、公布資料別紙4）",
      "url": "https://www.fdma.go.jp/pressrelease/houdou/items/230531_yobou.pdf",
      "retrieved_on": "2026-12-05",
      "downloaded_file": "docs/fdma_20230531_battery_ordinance_and_notice_promulgation.pdf"
    },
    "fdma_558": {
      "title": "蓄電池設備の出火防止措置及び延焼防止措置に関する基準における標準規格の例の追加について（通知）（消防予第558号）",
      "url": "https://www.fdma.go.jp/laws/tutatsu/items/251223_yobou_1.pdf",
      "retrieved_on": "2026-12-05",
      "downloaded_file": "docs/fdma_20251223_558_battery_standards.pdf"
    },
    "fdma_333": {
      "title": "「自家発電設備、蓄電池設備及び燃料電池設備に係る技術基準の運用について（通知）」の一部改正について（消防予第333号）",
      "url": "https://www.fdma.go.jp/laws/tutatsu/items/250730_yobou_03.pdf",
      "retrieved_on": "2026-12-05",
      "downloaded_file": "docs/fdma_20250730_333_emergency_power_standards.pdf"
    },
    "fdma_200": {
      "title": "「リチウムイオン蓄電池の貯蔵及び取扱いに係る運用について」の全部改正について（消防危第200号）",
      "url": "https://www.fdma.go.jp/singi_kento/kento/2026/06/29/items/08_sankoushiryou1-2.pdf",
      "retrieved_on": "2026-12-05",
      "downloaded_file": "docs/fdma_lithium_battery_hazardous_handling_notice.pdf"
    },
    "dc_review_2026": {
      "title": "データセンターにおけるリチウムイオン蓄電池設備に係る消防法令上の取扱いについて（2026年6月29日、資料1-3）",
      "url": "https://www.fdma.go.jp/singi_kento/kento/2026/06/29/items/06_shiryou1-3.pdf",
      "retrieved_on": "2026-12-05",
      "downloaded_file": "docs/fdma_20260629_data_center_battery_review.pdf"
    },
    "draft_20261106": {
      "title": "危険物の規制に関する規則の一部を改正する省令（案）等に対する意見公募",
      "url": "https://www.fdma.go.jp/pressrelease/houdou/items/20261106_kiho.pdf",
      "retrieved_on": "2026-12-05",
      "downloaded_file": "docs/fdma_20261106_battery_hazardous_rules_draft.pdf"
    }
  },
  "offices": [
    {
      "name": "印西地区消防組合消防本部",
      "division": "予防課 建築設備係",
      "official_page_url": "https://fire-inzaichiku.eco.coocan.jp/chousyatel.html",
      "public_phone": "0476-46-9974",
      "source": [
        {"document_id": "contacts", "section": "予防課欄（条番号なし）", "quote": "建築設備係　　０４７６－４６－９９７４"},
        {"document_id": "organization", "section": "第11条 表・建築設備係第1・2号", "quote": "消防用設備等の設置指導及び検査に関すること。"}
      ]
    },
    {
      "name": "印西地区消防組合消防本部",
      "division": "予防課 危険物係",
      "official_page_url": "https://fire-inzaichiku.eco.coocan.jp/chousyatel.html",
      "public_phone": "0476-46-9976",
      "source": [
        {"document_id": "contacts", "section": "予防課欄（条番号なし）", "quote": "危険物係　　　 ０４７６－４６－９９７６"},
        {"document_id": "organization", "section": "第11条 表・危険物係第1号", "quote": "危険物の規制に関すること。"}
      ]
    },
    {
      "name": "印西地区消防組合消防本部",
      "division": "予防課 指導調査係",
      "official_page_url": "https://fire-inzaichiku.eco.coocan.jp/chousyatel.html",
      "public_phone": "0476-46-9971",
      "source": [
        {"document_id": "contacts", "section": "予防課欄（条番号なし）", "quote": "指導調査係　　０４７６－４６－９９７１"},
        {"document_id": "local_battery_notice", "section": "p.2 問合せ先", "quote": "問合せ先 印西地区消防組合消防本部 予防課 指導調査係"}
      ]
    }
  ],
  "rules": [
    {
      "topic": "印西市の消防管轄",
      "threshold_figure": {"fire_authority": "印西地区消防組合消防本部", "parcel_specific_station": "not confirmed"},
      "source": [
        {"document_id": "union_charter", "section": "第2・3条", "quote": "組合は、印西市及び白井市"},
        {"document_id": "authority_ordinance", "section": "第2条第1号、第3条", "quote": "名称　印西地区消防組合消防本部"}
      ]
    },
    {
      "topic": "火気設備条例の国の根拠",
      "threshold_figure": {"basis": "消防法第9条、消防法施行令第5条・第5条の4、対象火気省令"},
      "source": [
        {"document_id": "fire_service_act", "section": "第9条", "quote": "政令で定める基準に従い市町村条例でこれを定める。"},
        {"document_id": "fire_service_order", "section": "第5条第1項", "quote": "法第九条の規定に基づく条例の制定に関する基準"},
        {"document_id": "equipment_standards", "section": "現行第3条第18号", "quote": "蓄電池容量が十キロワット時以下のもの"}
      ]
    },
    {
      "topic": "蓄電池の設備基準適用",
      "threshold_figure": {
        "unit": "kWh",
        "excluded_unconditionally_lte": 10,
        "excluded_with_notice_section_2_protection": {"gt": 10, "lte": 20},
        "subject_without_protection": {"gt": 10, "lte": 20},
        "subject_gt": 20
      },
      "source": [
        {"document_id": "local_ordinance", "section": "第13条第1項", "quote": "蓄電池容量が10キロワット時以下のもの及び蓄電池容量が10キロワット時を超え20キロワット時以下のものであって"}
      ]
    },
    {
      "topic": "蓄電池の設置届出",
      "threshold_figure": {"unit": "kWh", "notification_gt": 20, "recipient": "消防署長", "form": "別記第4号様式", "days_before_work_start": 7},
      "source": [
        {"document_id": "local_ordinance", "section": "第44条第13号", "quote": "蓄電池容量が20キロワット時以下のものを除く。"},
        {"document_id": "local_rules", "section": "第5条第1項第2号", "quote": "工事開始の7日前"}
      ]
    },
    {
      "topic": "蓄電池の耐震・屋内設置",
      "threshold_figure": {"requirements": ["転倒・亀裂・破損防止", "開放形鉛蓄電池の耐酸性床又は台", "原則不燃区画・防火戸・換気", "キュービクル等の条件付き例外"]},
      "source": [
        {"document_id": "local_ordinance", "section": "第13条第1・2項、第11条第1項第1・3・4号", "quote": "地震等により容易に転倒し、亀裂し、又は破損しない構造"}
      ]
    },
    {
      "topic": "蓄電池の屋外建築物離隔・雨水",
      "threshold_figure": {
        "default_min_m": 3,
        "conditional_exceptions": ["告示第3の延焼防止適合", "消防署長が認めるキュービクル式", "柱上・道路上の電気事業者用", "開口部のない不燃外壁に面する場合"],
        "rain_protection": "筐体の雨水等浸入防止措置"
      },
      "source": [
        {"document_id": "local_ordinance", "section": "第13条第3・4項、第11条の2第1項第4号", "quote": "建築物から3メートル以上の距離を保たなければならない。"},
        {"document_id": "equipment_standards", "section": "第14条第5号、第16条第4号", "quote": "その筐体は雨水等の浸入防止の措置が講じられたものとすること。"}
      ]
    },
    {
      "topic": "一般UPSの換気・保守離隔",
      "threshold_figure": {"requirement": "換気、点検及び整備に支障のない距離", "universal_numeric_clearance_m": "not confirmed"},
      "source": [
        {"document_id": "local_ordinance", "section": "第11条第1項第3号の2、第13条第2・4項", "quote": "換気、点検及び整備に支障のない距離"}
      ]
    },
    {
      "topic": "消防用非常電源の非キュービクル蓄電池離隔",
      "threshold_figure": {
        "scope": "消防法施行規則第12条第1項第4号に該当又は準用される場合",
        "wall_min_m": 0.1,
        "equipment_mutual_min_m": 0.6,
        "mutual_min_m_if_height_gt_1_6_m": 1.0,
        "charger_box_front_min_m": 1.0,
        "general_IT_UPS_application": "not confirmed"
      },
      "source": [
        {"document_id": "fire_service_rules", "section": "第12条第1項第4号ハ(ハ)(1)・(2)・(5)", "quote": "〇・六メートル（架台等を設けることによりそれらの高さが一・六メートルを超える場合にあつては、一・〇メートル）以上"}
      ]
    },
    {
      "topic": "蓄電池の規格・最近の改正",
      "threshold_figure": {
        "kWh_revision_effective_date": "2024-01-01",
        "outfire_notice_section_2": ["JIS C 8715-2", "JIS C 63115-2", "同等以上"],
        "fire_spread_notice_section_3_requires_section_2": true,
        "fire_spread_notice_section_3": ["JIS C 4411-1", "JIS C 4412", "JIS C 4441", "同等以上"],
        "examples_added_2025_12_23": {"outfire": "UL1973", "fire_spread": "UL9540"},
        "product_acceptance_in_inzai": "not confirmed"
      },
      "source": [
        {"document_id": "fdma_306", "section": "第五1、第六1・2", "quote": "令和６年１月１日から施行"},
        {"document_id": "battery_safety_notice", "section": "第2・第3（PDF p.24～25）", "quote": "第二に定めるもので、かつ"},
        {"document_id": "fdma_558", "section": "記1・2", "quote": "ＵＬ1973"},
        {"document_id": "fdma_558", "section": "記2", "quote": "ＵＬ9540"}
      ]
    },
    {
      "topic": "国のモデル条例",
      "threshold_figure": {"model_version": "2026-01-01", "battery_notification_gt_kWh": 20, "outdoor_default_min_m": 3, "direct_local_law": false},
      "source": [
        {"document_id": "model_ordinance", "section": "第13条第3項、第44条第13号", "quote": "蓄電池容量が20キロワット時以下のものを除く。"}
      ]
    },
    {
      "topic": "複数台蓄電池のkWh判定・経過措置",
      "threshold_figure": {
        "conditional_grouping": "告示第3に適合し、電池及び機器を一箱に収納する場合の箱ごとの判定",
        "project_grouping": "not confirmed",
        "local_revision": "令和5年条例第11号附則第2～4項の対象条項限定経過措置",
        "blanket_new_build_exemption": false
      },
      "source": [
        {"document_id": "fdma_332", "section": "記3(2)、別紙3・参考", "quote": "当該箱ごとに"},
        {"document_id": "local_ordinance", "section": "附則（令和5年条例第11号）第2～4項", "quote": "新たに該当することとなるもの"}
      ]
    },
    {
      "topic": "固定式内燃機関発電設備の届出",
      "threshold_figure": {
        "required_for": "固定して用いる内燃機関発電設備",
        "exception": "条例第12条第4項の条件を満たす気体燃料・小出力等の設備",
        "diesel_output_lower_threshold": "条文に出力下限の記載なし",
        "days_before_work_start": 7
      },
      "source": [
        {"document_id": "local_ordinance", "section": "第44条第12号、第12条第4項", "quote": "内燃機関を原動力とする発電設備のうち、固定して用いるもの"},
        {"document_id": "local_rules", "section": "第5条第1項第2号", "quote": "工事開始の7日前"}
      ]
    },
    {
      "topic": "発電機・燃料タンクの配置",
      "threshold_figure": {
        "outdoor_building_default_min_m": 3,
        "tank_engine_default_horizontal_min_m": 2,
        "tank_engine_alternative": "防火上有効な遮へい",
        "individual_proviso_acceptance": "not confirmed",
        "structure": ["点検可能位置", "防振", "防火上有効な排気筒", "発電機・燃料タンク等の固定"]
      },
      "source": [
        {"document_id": "local_ordinance", "section": "第12条第1～3項、第11条第2項", "quote": "建築物から3メートル以上の距離"},
        {"document_id": "local_ordinance", "section": "第12条第2・3項、第3条第1項第17号ウ", "quote": "2メートル以上の水平距離を保つか、又は防火上有効な"}
      ]
    },
    {
      "topic": "消防用非常電源の非キュービクル発電設備離隔",
      "threshold_figure": {
        "scope": "消防法施行規則第12条第1項第4号ロ(ハ)",
        "device_surround_min_m": 0.6,
        "tank_engine_preheating_min_m": 2,
        "tank_engine_other_min_m": 0.6,
        "control_box_front_min_m": 1,
        "alternative": "不燃材料の防火上有効な遮へい物",
        "automatic_replacement_of_local_2_m_rule": false
      },
      "source": [
        {"document_id": "fire_service_rules", "section": "第12条第1項第4号ロ(ハ)(1)～(3)", "quote": "予熱する方式の原動機にあつては二メートル以上、その他の方式の原動機にあつては〇・六メートル以上"}
      ]
    },
    {
      "topic": "変電設備の基準及び届出",
      "threshold_figure": {
        "equipment_scope_gt_kW": 20,
        "notification": {"voltage_category": ["高圧", "特別高圧"], "total_output_gt_kW": 50},
        "outdoor_default_min_m": 3,
        "days_before_work_start": 7,
        "kVA_conversion": "not confirmed"
      },
      "source": [
        {"document_id": "local_ordinance", "section": "第11条第1・2項", "quote": "全出力20キロワット以下のもの及び"},
        {"document_id": "local_ordinance", "section": "第44条第9号", "quote": "全出力50キロワット以下のものを除く。"},
        {"document_id": "local_rules", "section": "第5条第1項第2号", "quote": "工事開始の7日前"}
      ]
    },
    {
      "topic": "軽油・灯油・重油の指定数量",
      "threshold_figure": {
        "conditional_on": "記載の非水溶性液体の法分類に該当すること",
        "diesel": {"class": "第4類第2石油類・非水溶性液体", "designated_quantity_L": 1000, "small_quantity_gte_L": 200, "small_quantity_lt_L": 1000},
        "kerosene": {"class": "第4類第2石油類・非水溶性液体", "designated_quantity_L": 1000, "small_quantity_gte_L": 200, "small_quantity_lt_L": 1000},
        "heavy_oil": {"class": "第4類第3石油類・非水溶性液体", "designated_quantity_L": 2000, "small_quantity_gte_L": 400, "small_quantity_lt_L": 2000},
        "individual_product_classification": "not confirmed"
      },
      "source": [
        {"document_id": "fire_service_act", "section": "別表第1備考第14・15号", "quote": "第二石油類とは、灯油、軽油"},
        {"document_id": "fire_service_act", "section": "別表第1備考第15号", "quote": "第三石油類とは、重油"},
        {"document_id": "hazardous_order", "section": "第1条の11・別表第3、第4類第2・3石油類非水溶性液体欄", "quote": "一、〇〇〇"},
        {"document_id": "hazardous_order", "section": "別表第3、第4類第3石油類非水溶性液体欄", "quote": "二、〇〇〇"},
        {"document_id": "local_ordinance", "section": "第31条・第46条第1項", "quote": "指定数量の5分の1以上"}
      ]
    },
    {
      "topic": "少量危険物基準と手続",
      "threshold_figure": {
        "general_rules": "指定数量未満全般に条例第30条",
        "small_quantity_ratio_gte": 0.2,
        "small_quantity_ratio_lt": 1,
        "days_before_storage_or_handling_start": 7,
        "days_after_discontinuation_lte": 7,
        "form_start": "別記第13号様式",
        "form_discontinuation": "別記第14号様式",
        "residential_exception_applies_to_data_center": false
      },
      "source": [
        {"document_id": "fire_service_act", "section": "第9条の4", "quote": "市町村条例でこれを定める。"},
        {"document_id": "local_ordinance", "section": "第30・31条、第46条第1項", "quote": "指定数量の5分の1以上"},
        {"document_id": "local_rules", "section": "第8条第1・2項", "quote": "貯蔵し、又は取り扱おうとする日の7日前まで"},
        {"document_id": "local_rules", "section": "第8条第2項", "quote": "廃止の日から7日以内"}
      ]
    },
    {
      "topic": "指定数量以上の許可及び複数危険物の合算",
      "threshold_figure": {
        "ratio": "R = sum(quantity_i / designated_quantity_i)",
        "national_permit_regime_gte_R": 1,
        "local_small_quantity_regime_gte_R": 0.2,
        "requirements": ["設置・変更許可", "完成検査後に使用"],
        "same_place_boundary_and_project_quantity": "not confirmed"
      },
      "source": [
        {"document_id": "fire_service_act", "section": "第10条第2項、第11条第1・5項", "quote": "その商の和が一以上"},
        {"document_id": "local_ordinance", "section": "第32条", "quote": "指定数量の5分の1の数量で除し、その商の和が1以上"}
      ]
    },
    {
      "topic": "少量危険物の屋外空地",
      "threshold_figure": {
        "tank_or_metal_container": {"ratio_gte": 0.5, "ratio_lt": 1, "min_m": 1},
        "other_container_low": {"ratio_gte": 0.2, "ratio_lt": 0.5, "min_m": 1},
        "other_container_high": {"ratio_gte": 0.5, "ratio_lt": 1, "min_m": 2},
        "alternatives": ["防火上有効な塀", "開口部のない防火構造又は不燃材料の壁に面する場合"],
        "tank_or_metal_container_ratio_0_2_to_0_5_uniform_numeric_rule": "not confirmed",
        "individual_alternative_acceptance": "not confirmed"
      },
      "source": [
        {"document_id": "local_ordinance", "section": "第31条の3第2項第1号・表・ただし書", "quote": "空地を保有するか、又は防火上有効な塀を設けること。"}
      ]
    },
    {
      "topic": "少量タンクの構造・検査",
      "threshold_figure": {"requirements": ["耐震固定", "直近開閉弁", "配管損傷防止", "流出防止措置"], "tank_test": "条例第47条・施行規則第9条により確認", "universal_indoor_small_tank_spacing_m": "not confirmed"},
      "source": [
        {"document_id": "local_ordinance", "section": "第31条の4第2項第2・8～10号、第47条", "quote": "その流出を防止するための有効な措置"},
        {"document_id": "local_rules", "section": "第9条", "quote": "水張検査又は水圧検査の申請等"}
      ]
    },
    {
      "topic": "許可対象屋外タンク貯蔵所の保有空地",
      "threshold_figure": {
        "scope": "危険物政令第11条第1項第2号の標準値",
        "bands": [
          {"R_lte": 500, "min_m": 3},
          {"R_gt": 500, "R_lte": 1000, "min_m": 5},
          {"R_gt": 1000, "R_lte": 2000, "min_m": 9},
          {"R_gt": 2000, "R_lte": 3000, "min_m": 12},
          {"R_gt": 3000, "R_lte": 4000, "min_m": 15},
          {"R_gt": 4000, "min_m_formula": "max(d, h, 15)"}
        ],
        "d_definition": "最大直径、横型は横の長さ（m）",
        "h_definition": "タンク高さ（m）"
      },
      "source": [
        {"document_id": "hazardous_order", "section": "第11条第1項第2号・表", "quote": "指定数量の倍数が五百以下の屋外タンク貯蔵所"},
        {"document_id": "hazardous_order", "section": "第11条第1項第2号・表", "quote": "十五メートル未満であつてはならない。"}
      ]
    },
    {
      "topic": "屋外タンクの敷地境界距離",
      "threshold_figure": {
        "scope": "危険物政令第11条第1項第1号の2・表第2区分",
        "measured_to": "タンク側板",
        "flash_point_bands_C": [
          {"lt": 21, "min_m_formula": "max(1.8*d, h)"},
          {"gte": 21, "lt": 70, "min_m_formula": "max(1.6*d, h)"},
          {"gte": 70, "min_m_formula": "max(d, h)"}
        ],
        "d_definition": "最大直径、横型は横の長さ（m）",
        "h_definition": "タンク高さ（m）",
        "project_table_category": "not confirmed"
      },
      "source": [
        {"document_id": "hazardous_order", "section": "第11条第1項第1号の2・表第2区分", "quote": "敷地の境界線から"},
        {"document_id": "hazardous_order", "section": "同表・21度以上70度未満", "quote": "直径等の数値に一・六を乗じて得た数値"}
      ]
    },
    {
      "topic": "屋外タンクの保安距離",
      "threshold_figure": {"offsite_residence_min_m": 10, "designated_schools_hospitals_etc_min_m": 30, "designated_cultural_property_buildings_min_m": 50, "individual_relaxation": "not confirmed"},
      "source": [
        {"document_id": "hazardous_order", "section": "第11条第1項第1号、第9条第1項第1号イ～ハ", "quote": "十メートル以上"},
        {"document_id": "hazardous_order", "section": "第9条第1項第1号ロ・ハ", "quote": "三十メートル以上"},
        {"document_id": "hazardous_order", "section": "第9条第1項第1号ハ", "quote": "五十メートル以上"},
        {"document_id": "hazardous_rules", "section": "第11条", "quote": "総務省令で定める学校、病院、劇場その他多数の人を収容する施設"}
      ]
    },
    {
      "topic": "屋外タンク空地の条件付き短縮",
      "threshold_figure": {
        "same_site_adjacent_class_4_flash_gte_70_C": {"minimum_table_fraction": "2/3", "absolute_min_m": 3},
        "wall_cooling_relaxation": "耐火塀等・散水設備等・告示要件による条件付き特例",
        "automatic_zero_distance_with_wall": false
      },
      "source": [
        {"document_id": "hazardous_rules", "section": "第15条第1～3項、第2項第1号", "quote": "空地の幅の三分の二を下回らず、かつ、三メートルを下回らないこと。"}
      ]
    },
    {
      "topic": "高引火点危険物屋外タンクの特例",
      "threshold_figure": {
        "required_flash_point_gte_C": 100,
        "storage_handling_temperature_lt_C": 100,
        "only_high_flash_point_materials": true,
        "all_subsection_3_conditions_required": true,
        "open_space_bands": [
          {"R_lte": 2000, "min_m": 3},
          {"R_gt": 2000, "R_lte": 4000, "min_m": 5},
          {"R_gt": 4000, "min_m_formula": "max(max(d,h)/3, 5)"}
        ],
        "heavy_oil_name_alone_sufficient": false,
        "project_application": "not confirmed"
      },
      "source": [
        {"document_id": "hazardous_order", "section": "第9条第2項", "quote": "引火点が百度以上の第四類の危険物"},
        {"document_id": "hazardous_rules", "section": "第22条の2の3第1・3項第1・2号", "quote": "高引火点危険物のみを百度未満の温度で貯蔵し、又は取り扱うもの"}
      ]
    },
    {
      "topic": "屋内・地下タンク貯蔵所の間隔",
      "threshold_figure": {
        "indoor_wall_and_mutual_min_m": 0.5,
        "underground_tank_room_gap_min_m": 0.1,
        "underground_top_depth_min_m": 0.6,
        "underground_mutual_min_m": 1,
        "underground_mutual_if_total_capacity_lte_100_D_min_m": 0.5,
        "structure_specific_provisos": "地下タンク第2・3項を別途確認",
        "automatic_application_to_small_quantity_tanks": false
      },
      "source": [
        {"document_id": "hazardous_order", "section": "第12条第1項第2号・第2項", "quote": "〇・五メートル以上の間隔"},
        {"document_id": "hazardous_order", "section": "第13条第1項第2～4号・第2・3項", "quote": "一メートル（当該二以上の地下貯蔵タンクの容量の総和が指定数量の百倍以下であるときは、〇・五メートル）以上"}
      ]
    },
    {
      "topic": "燃料を消費する一般取扱所の特例",
      "threshold_figure": {"conditional_R_lt": 10, "subsection_3_equipment_surround_min_m": 3, "conditions": "第28条の57第3項全条件及び耐火壁・柱等のただし書", "roof_installation": "第4項の別条件", "project_facility_classification": "not confirmed"},
      "source": [
        {"document_id": "hazardous_order", "section": "第19条第1・2項第3号", "quote": "危険物を消費するボイラー又はバーナー"},
        {"document_id": "hazardous_rules", "section": "第28条の57第3項第1号・第4項", "quote": "当該設備の周囲に幅三メートル以上の空地"}
      ]
    },
    {
      "topic": "蓄電池電解液及び発電機との危険物合算除外",
      "threshold_figure": {
        "kWh_and_electrolyte_L_separate_assessment": true,
        "battery_electrolyte_class_and_volume": "not confirmed",
        "fire_resistant_box": "第1・第2中1の対象適合、箱等内危険物総量<D、表示、別紙1適合",
        "generator_battery_exclusion": "第2中2の各設備危険物総量<D、表示、開口部防火措置等",
        "cubicle_steel_thickness_min_mm_or_equivalent": 1.6,
        "conditional_mutual_distance_exception": "第2中3・第3中1",
        "blanket_tank_engine_or_building_or_maintenance_exemption": false,
        "project_acceptance_in_inzai": "not confirmed"
      },
      "source": [
        {"document_id": "dc_review_2026", "section": "PDF p.3 危険物保安基準の概要", "quote": "内部の電解液が消防法上の危険物"},
        {"document_id": "fdma_200", "section": "別添第1、第2中1・2・3、第3中1", "quote": "耐火性収納箱等内の危険物の総量が指定数量未満"},
        {"document_id": "fdma_200", "section": "別添第2中2", "quote": "厚さ1.6㎜以上の鋼板"}
      ]
    },
    {
      "topic": "消防用非常電源とIT負荷の兼用",
      "threshold_figure": {"revision_notice_date": "2025-07-30", "reserve": "消防用非常負荷の必要電力量を常時確保", "circuit_separation_and_project_acceptance": "not confirmed"},
      "source": [
        {"document_id": "fdma_333", "section": "本文、別添1第4・5", "quote": "非常用負荷に用いるために必要な電力量を常時確保しておかなければならない"}
      ]
    },
    {
      "topic": "2026年の検討・意見公募",
      "threshold_figure": {
        "UL9540A_final_notice_and_local_acceptance": "not confirmed",
        "sprinkler_revision_document_status": "改正案・意見公募",
        "comment_deadline": "2026-12-07",
        "use_draft_as_enacted_rule": false
      },
      "source": [
        {"document_id": "dc_review_2026", "section": "PDF p.9 令和8年度の検討事項等", "quote": "UL9540Aの各試験区分"},
        {"document_id": "draft_20261106", "section": "3・5、別紙2第1(2)", "quote": "意見公募の結果を踏まえ、当該省令等を公布する予定です。"}
      ]
    },
    {
      "topic": "事前協議・特例申請・防火対象物使用開始",
      "threshold_figure": {"special_application": "施行規則第3条の申請・審査", "building_use_start_notice_days_before": 7, "building_use_scope": "条例第43条の範囲・除外に従う", "approval_for_project": "not confirmed"},
      "source": [
        {"document_id": "local_rules", "section": "第3条第1・2項", "quote": "消防長又は消防署長に申請しなければならない。"},
        {"document_id": "local_ordinance", "section": "第43条", "quote": "使用開始の日の7日前までに"}
      ]
    }
  ],
  "not_confirmed": [
    "候補地の町字・地番に対応する提出先消防署",
    "掲載基準日2026-04-23より後の印西条例の未収録改正の有無",
    "採用製品の燃料・電解液の類別、品名、水溶性、引火点及びリットル数",
    "当該蓄電池のkWh集計単位及び規格適合資料の受理",
    "一般IT用UPSに一律適用する前面・側面・背面の数値離隔",
    "変電設備全出力のkWとkVAの扱い",
    "同一の場所の範囲、主タンク・デイタンク・配管・電解液の計上、危険物取扱数量",
    "危険物施設区分、許可単位及び各距離短縮・合算除外の個別適用",
    "UL9540Aによる合算除外の最終運用通知と印西での受理",
    "既設経過措置及び消防用非常電源兼用の計画への適用"
  ],
  "prior_consultation": [
    "候補地住所・用途・管轄消防署・受付方法",
    "電池種類・kWh・接続構成・告示第2と第3の適合・筐体開口と雨水",
    "IT用UPSと消防用非常電源の区別・負荷確保・回路切離し・保守時対応",
    "発電機の固定・燃料・出力・排気・防振・変電設備の受電電圧と全出力",
    "燃料及び電解液の分類・最大量・取扱計画・同一場所での合算",
    "主タンク・デイタンク・一般取扱所の許可区分と完成検査",
    "建築物離隔・保守距離・タンク保有空地・保安距離・敷地境界・壁と塀の適合",
    "特例申請・経過措置・最新運用通知の適用",
    "設備工事・燃料貯蔵・許可・検査・防火対象物使用開始を分けた工程"
  ]
}
```
