# PikaSite Software Factory

[English](SOFTWARE_FACTORY.md) · **日本語**

PikaSite は c0mpiled の **Data Center Supply Chain（データセンターのサプライチェーン）** 課題に取り組むために開発しました。Software Factory では、仕様書をもとに AI で実装を支援し、エージェントのレビューで見つかった問題を修正して回帰テストで確かめます。 [c0mpiled の課題](https://luma.com/tptokyo2026_c0mpiled15)

## AI 通話から候補地情報の更新まで

![PikaSite が確認の必要な項目を洗い出し、AI 音声サービスの通話を文字起こしして、質問 ID と比較タグを付けた回答を抽出する。通話終了後に回答が保存されると、地図のピンと回答カードが更新される。Software Factory は通話結果を再現して地図の更新を検証する。](../diagrams/pikasite-software-factory.png)

通話中は音声サービスから照会パネルに文字起こしが届きます。通話が終わると、PikaSite は応答を検証し、各回答を対応する質問に紐づけて候補地に保存します。保存が成功すると、その場で地図のピンと回答カードが更新され、記録済みの回答と未回答の質問を確認できます。検討書でも同じ記録を読み込み、公開データによる推定と並べて表示します。 [音声サービス](../voice/README.md)、[通話結果と保存処理](../src/engine/voiceCalls.ts)、[地図の更新](../src/components/InquiryMapUpdates.tsx)、[検討書](../src/components/Report.tsx)

![印西の地図に通話の回答が表示され、保存後に候補地のピンが緑に変わる。](screens/software-factory-map-update.gif)

*検証用の通話データを使った PikaSite の印西地図。回答が保存されると、候補地のピンが緑に変わり、カードに「Saved」と表示されます。*

ブラウザーテストでは、通話中の地図表示、保存後の表示、再読み込み後も回答が残ることを確認します。現在の音声通話は LiveKit を使ってブラウザー上で行います。行政機関などの実際の電話番号への発信は今後の計画です。 [ブラウザー回帰テスト](../tests/inquiry-workflow.spec.ts)

## 開発の流れ

| 工程 | PikaSite での取り組み |
| --- | --- |
| **仕様と設計** | 候補地の評価手順、データの出典、アーキテクチャ、10 項目の受け入れ基準を仕様書にまとめます。レビュアーはこの基準で動作中のアプリを評価します。 [仕様書](SPEC.md) |
| **AI 支援による実装** | コーディングエージェントが機能を実装し、修正指示書に沿って対応します。プロンプト入力画面や照会フローへの変更もリポジトリに記録しています。 [プロンプト入力画面の変更](https://github.com/cloneisjun/PikaSite/commit/38e97d69bd9d8052b583a1338d6336a34f54036d)、[照会フローの変更](https://github.com/cloneisjun/PikaSite/commit/4932f77bd050e5aeb72877ce5bf9ff346d4bdf7a) |
| **AI レビュー** | Copilot CLI のランナーが、データセンター設計、データ品質、セキュリティ、UX など 10 の観点からレビューを実行し、指摘を重要度別に記録します。5 回のレビューで計 50 件の報告を保存しています。 [レビューランナー](../reviews/run-review.sh)、[レビュー記録](../reviews) |
| **テストと品質保証** | レビューの指摘を修正指示書にまとめ、次の実装に引き継ぎます。Vitest は評価ルールを、Playwright はプロンプト画面から地図への引き継ぎや再読み込み後の回答の保持を検証します。 [修正指示書](../reviews/fix-prompt-6.txt)、[単体テスト](../src/engine/engine.test.ts)、[ブラウザーテスト](../tests/inquiry-workflow.spec.ts) |
| **公開** | メンテナーが GitHub Actions のワークフローを実行し、アプリをビルドして GitHub Pages に公開します。 [Pages ワークフロー](../.github/workflows/deploy-pages.yml) |

第 5 回のレビューでは、用途地域のデータが区画全体をカバーしているにもかかわらず、住居系用途地域との重複がわずか 2.5% の候補地が誤って除外される問題が見つかりました。指摘を修正指示書にまとめて除外条件を絞り込み、しきい値をまたぐケースを回帰テストに追加しました。 [レビューの指摘](../reviews/round5/04-dc-domain-expert.json)、[修正指示書](../reviews/fix-prompt-6.txt)、[回帰テスト](../src/engine/engine.test.ts)

PikaSite は開発事業者が確認すべき点を整理し、電力会社や自治体への質問案を作成します。 [PikaSite を試す](https://cloneisjun.github.io/PikaSite/)

[Mermaid ソース](../diagrams/pikasite-software-factory.mmd) · [編集用 Excalidraw](../diagrams/pikasite-software-factory.excalidraw) · [SVG](../diagrams/pikasite-software-factory.svg)
