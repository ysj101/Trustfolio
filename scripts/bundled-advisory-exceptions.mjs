/**
 * `scripts/check-bundled-advisories.mjs` が許容する例外の一覧（issue #272）。
 *
 * 目的:
 *   Vite+ の配布物に同梱（インライン化）されたパッケージは、`pnpm-workspace.yaml` の
 *   `overrides` で修正版へ強制できない。修正版を取り込む手段が「Vite+ 側の更新を待つ」以外に
 *   ない検出について、影響経路を評価したうえで一時的に許容する。
 *
 * 内容:
 *   各例外は、同梱元（`bundle`）・パッケージ名（`package`）・版（`version`）・GHSA ID（`ghsaIds`）の
 *   組である。各例外の直前のコメントに、理由・影響経路の評価・解除条件を記録する。
 *
 * 注意:
 *   - 例外は同梱元の版まで一致した場合にだけ適用される。vite-plus を更新すると同梱元の版が
 *     変わり、すべての例外が一致しなくなって検査が失敗する。これは、更新のたびに同梱物の
 *     脆弱性を再評価させるための意図的な限定である（fail fast）。更新時は、
 *     `pnpm audit:bundled` の出力をもとに本一覧を見直すこと（手順は
 *     docs/UPGRADE_STRATEGY.md の「Vite+（vp）への一本化の記録」を参照）。
 *   - どの検出にも一致しない例外があると検査は失敗する。解消した例外は削除すること。
 *   - 以下の影響経路の評価（同梱物の位置・読み込み元・起動条件）は、各例外の `bundle` に記した版の
 *     配布物（`dist/`）を実際に読んで確認したものである。各例外のコメントには同梱元の版を書かない
 *     （版の正は `bundle` とする）。評価と再確認の経緯（日付・版・issue / PR）は、
 *     docs/UPGRADE_STRATEGY.md の「履歴」の節に記録する。
 *
 * @type {Array<{ bundle: string, package: string, version: string, ghsaIds: string[] }>}
 */
export const BUNDLED_ADVISORY_EXCEPTIONS = [
  // picomatch 2.3.1（@voidzero-dev/vite-plus-core の dist/vite/node/chunks/node.js に同梱）
  //   理由: 修正版（2.3.2）は公開済みだが、同梱されたコピーには pnpm-workspace.yaml の
  //     overrides（picomatch@<2.3.2 → 2.3.2）が効かない。移行前の単体の vite 8.3.3 は picomatch を
  //     通常の依存として解決していたため（overrides により 4.0.7 以上）、本検出は移行で新たに生じた。
  //   影響経路の評価: vite に同梱された chokidar 3.6.0 が使う anymatch 3.1.3 と readdirp 3.6.0 が使う。
  //     chokidar は vite のサーバーを生成する処理（_createServer）で server.watch が null でないときに
  //     起動し、プロジェクトのルート・設定ファイル・env ファイルを監視する。本リポジトリは開発サーバー
  //     （vp dev）を使わないが、Vitest は内部で vite のサーバーを生成するため、vp test の実行時に
  //     動作しうる。照合するパターンは vite.config.ts の server.watch 等とプロジェクト内のパスに
  //     由来する。GHSA-c2c7-rcm5-vvqj（extglob の量指定子による ReDoS）と
  //     GHSA-3v7f-55p6-f55p（POSIX 文字クラスでの誤照合）は、いずれも攻撃者がパターンを
  //     指定できる場合に成立するが、本リポジトリではパターンを外部から受け取らない。
  //     GAS へデプロイする成果物には含まれない。
  //   解除条件: picomatch 2.3.2 以上（または picomatch を同梱しない構成）の vite-plus へ
  //     更新した時点で削除する。
  {
    bundle: '@voidzero-dev/vite-plus-core@8.3.8001',
    package: 'picomatch',
    version: '2.3.1',
    ghsaIds: ['GHSA-3v7f-55p6-f55p', 'GHSA-c2c7-rcm5-vvqj'],
  },
  // postcss-selector-parser 7.1.0（@voidzero-dev/vite-plus-core の dist/vite/node/chunks/build.js に同梱）
  //   理由: 修正版（7.1.6）は公開済みだが、同梱されたコピーには overrides が効かない。
  //     移行前の単体の vite 8.3.3 も、同じアドバイザリに該当する 7.1.1 を同梱していた。
  //   影響経路の評価: CSS Modules の処理（postcss-modules-local-by-default / postcss-modules-scope）が
  //     使う。build.js は vite が CSS Modules を処理するときに動的に読み込む。本リポジトリの
  //     vp build の入力（src/main.ts）は CSS を import しておらず、CSS は Tailwind CSS の CLI
  //     （scripts/build-styles.sh）が vite を介さずに生成する。解析する CSS も外部から入力されない。
  //   解除条件: postcss-selector-parser 7.1.6 以上を同梱した vite-plus へ更新した時点で削除する。
  {
    bundle: '@voidzero-dev/vite-plus-core@8.3.8001',
    package: 'postcss-selector-parser',
    version: '7.1.0',
    ghsaIds: ['GHSA-rj75-hqrm-r3gf'],
  },
  // follow-redirects 1.16.0（@voidzero-dev/vite-plus-core の dist/vite/node/chunks/node.js に同梱）
  //   理由: 修正版（GHSA-8r9p-f939-6h3c・GHSA-q3jh-wrc6-jgq8 は 1.16.1。2026-10-01 公開。GHSA-mrwp-f3q8-3g9p は
  //     1.16.2。2026-10-26 公開。日付は日本時間）は公開済みだが、同梱されたコピーには overrides が効かない。
  //     2026-10-22 にアドバイザリの公表（2026-10-21）を受けて追加した。vite-plus 1.2.0 と、同日時点の
  //     最新版である 1.3.0 は、いずれも 1.16.0 を同梱しており、vite-plus の更新では解消できない（issue #286）。
  //     2026-11-02 に、GHSA-mrwp-f3q8-3g9p の公表（2026-10-31）を受けて同 ID を追加した。同日時点の最新版である
  //     vite-plus 1.4.0（2026-10-23 公開）は 1.16.2 より前に公開されており、更新では解消できない（issue #295）。
  //   影響経路の評価: vite に同梱された http-proxy-3 1.23.3 だけが使う。http-proxy-3 は、プロキシの
  //     設定で followRedirects が真の場合に限り、Node の http / https の代わりに follow-redirects で
  //     プロキシ先へ要求を送る（既定は偽であり、vite も真に設定しない）。http-proxy-3 のプロキシを
  //     生成するのは vite のプロキシミドルウェア（proxyMiddleware）だけであり、それを登録するのは、
  //     vite のサーバーを生成する処理（_createServer）で server.proxy が設定されている場合と、
  //     プレビューサーバー（preview）で解決後の preview.proxy が設定されている場合だけである。
  //     解決後の preview.proxy は、preview.proxy が未設定なら server.proxy を引き継ぐ
  //     （resolvePreviewOptions の `preview?.proxy ?? server.proxy`）。したがって、server.proxy と
  //     preview.proxy のどちらかを設定すると、いずれかのサーバーでプロキシが有効になりうる。
  //     本リポジトリの vite.config.ts は server と preview のいずれも設定しておらず、vp dev と
  //     vp preview も使わない。Vitest は内部で vite のサーバーを生成するが、server.proxy が未設定の
  //     ためプロキシミドルウェアは登録されない。この前提（解決後の server.proxy と preview.proxy が
  //     ともに未設定であること）は、vite.config.ts の forbidDevServerProxy プラグインが設定の解決時に
  //     検査し、崩れた場合は vp build / vp test 等を失敗させる（同プラグインの検証は tests/vite.config.test.ts）。
  //     GHSA-q3jh-wrc6-jgq8（配列形式のヘッダーによる認証ヘッダー除去の回避）と
  //     GHSA-8r9p-f939-6h3c（sensitiveHeaders の正規表現のエスケープ漏れ）は、いずれも
  //     follow-redirects が攻撃者の制御するクロスオリジンのリダイレクトを追従した場合に、
  //     認証ヘッダーがリダイレクト先へ送られるものである。GHSA-mrwp-f3q8-3g9p（別の realm で生成した
  //     配列を sensitiveHeaders に渡すと空として扱われ、呼び出し側が指定した認証ヘッダーがリダイレクト先へ
  //     送られる）も、follow-redirects がクロスオリジンのリダイレクトを追従した場合にだけ成立する。
  //     本リポジトリでは follow-redirects が要求を送ることがないため、いずれも成立しない。
  //     GAS へデプロイする成果物には含まれない。
  //   解除条件: follow-redirects 1.16.2 以上（または follow-redirects を同梱しない構成）の
  //     vite-plus へ更新した時点で削除する。削除するときは、vite.config.ts の forbidDevServerProxy
  //     プラグインと、その検証の tests/vite.config.test.ts も削除する。
  {
    bundle: '@voidzero-dev/vite-plus-core@8.3.8001',
    package: 'follow-redirects',
    version: '1.16.0',
    ghsaIds: ['GHSA-8r9p-f939-6h3c', 'GHSA-mrwp-f3q8-3g9p', 'GHSA-q3jh-wrc6-jgq8'],
  },
  // ws 8.22.2（@voidzero-dev/vite-plus-core の dist/vite/node/chunks/node.js に同梱）
  //   理由: 修正版（8.23.0。2026-11-13 公開。日付は日本時間）は公開済みだが、同梱されたコピーには
  //     pnpm-workspace.yaml の overrides（ws@>=8.0.0 <8.23.0 → 8.23.0 以上）が効かない。2026-12-04 に、
  //     アドバイザリの公表（2026-12-02）を受けて追加した。同日時点の最新版である vite-plus 1.8.0 が指定する
  //     @voidzero-dev/vite-plus-core 8.3.8001 も 8.22.2 を同梱しており、vite-plus の更新では解消できない
  //     （issue #322）。
  //   影響経路の評価: vite の WebSocket サーバーを生成する処理（createWebSocketServer）だけが使う。
  //     この処理は vite のサーバーを生成する処理（_createServer）から呼ばれ、解決後の server.ws が
  //     false のときは、ws を使わない何もしない実装を返す。本リポジトリは開発サーバー（vp dev）と
  //     プレビューサーバー（vp preview）を使わず、vp build は vite のサーバーを生成しない。Vitest は
  //     内部で vite のサーバーを生成するが、test.api・test.ui・test.browser がいずれも未設定のときは
  //     test.api を `{ middlewareMode: true }` に解決し、その場合は server.ws を false にする
  //     （Vitest の resolveApiServerConfig と vitest:config:server プラグイン）。本リポジトリの
  //     vite.config.ts の test は api・ui・browser を設定していないため、vp test で解決される server.ws は
  //     false であり、ws の WebSocket サーバーは生成されない（vp test の実行時の解決済み設定で確認した）。
  //     GHSA-37g9-w4hg-h9qr（接続相手が読み取りを止めたまま Ping を送り続けると、自動応答の Pong が
  //     際限なくバッファされてメモリが枯渇する）は、ws が接続を受け付けた場合にだけ成立する。
  //     本リポジトリでは ws が接続を受け付けることがないため、成立しない。
  //     GAS へデプロイする成果物には含まれない。
  //   解除条件: ws 8.23.0 以上（または ws を同梱しない構成）の vite-plus へ更新した時点で削除する。
  //     vite.config.ts の test に api・ui・browser のいずれかを設定するとき、または vp dev・vp preview を
  //     使い始めるときは、上記の前提が崩れるため、設定する前に本例外を再評価する。
  {
    bundle: '@voidzero-dev/vite-plus-core@8.3.8001',
    package: 'ws',
    version: '8.22.2',
    ghsaIds: ['GHSA-37g9-w4hg-h9qr'],
  },
  // cross-spawn 7.0.6（vite-plus の dist/command-<ハッシュ>.js に同梱。ハッシュは vite-plus の版ごとに変わる）
  //   理由: 修正版（既存の 2 件は 7.1.0、GHSA-w3gc-668g-rf8f は 7.1.1。ともに 2026-11-29 公開。
  //     日付は日本時間）は公開済みだが、同梱されたコピーには pnpm-workspace.yaml の
  //     overrides（cross-spawn@>=7.0.0 <7.1.1 → 7.1.1 以上）が効かない。
  //     2026-12-04 に、アドバイザリの公表（GHSA-ghv9-86vm-4v8m は 2026-12-01、GHSA-m6qr-m48x-3xhh は
  //     2026-12-04）を受けて追加した。同日時点の最新版である vite-plus 1.8.0（2026-11-24 公開）は
  //     修正版より前に公開されており、7.0.6 を同梱しているため、vite-plus の更新では解消できない
  //     （issue #322）。
  //     2026-12-06 に GHSA-w3gc-668g-rf8f（2026-12-05 公表）を追加した。npm の最新版である
  //     vite-plus 1.9.0 の配布物も 7.0.6 を同梱しており、更新では解消できない（issue #324）。
  //   影響経路の評価: vite-plus の CLI が子プロセスを起動する処理（runCommand・runCommandSilently ほか）が
  //     使う。このチャンクを読み込むのは、vpx、vp create、vp migrate、vp config と、vp lint --init・
  //     vp fmt --init・vp fmt --migrate が設定ファイルを整形する処理である。本リポジトリでは、vite-plus の
  //     更新手順で vp migrate を実行する。GHSA-ghv9-86vm-4v8m（バッチファイルへ渡す引数のエスケープ漏れに
  //     よるコマンド注入）と GHSA-m6qr-m48x-3xhh（二重引用符の前のバックスラッシュの扱いの誤りによる
  //     引数の注入）、GHSA-w3gc-668g-rf8f（コマンドの引用符・区切り文字や子プロセスの PATHEXT により
  //     バッチファイルの判定を回避した場合のコマンド注入）は、いずれも Windows で cmd.exe を介して
  //     コマンドを起動する場合にだけ成立する。
  //     同梱されたコピーの parseNonShell は、process.platform が win32 でなければ、引数をエスケープする
  //     処理（escape.js）と cmd.exe の組み立てを呼ばずに引数をそのまま返す。spawn / spawnSync は
  //     その結果を Node.js の child_process へ渡す。runCommand / runCommandSilently は shell を指定しない。
  //     本リポジトリの CI はすべて Linux（ubuntu-slim /
  //     ubuntu-latest）で動作し、README.md のセットアップ手順が対象とする開発環境は macOS と Linux である。
  //     したがって、該当する処理は実行されない。GAS へデプロイする成果物には含まれない。
  //   解除条件: cross-spawn 7.1.1 以上（または cross-spawn を同梱しない構成）の vite-plus へ更新した
  //     時点で削除する。CI または開発環境に Windows を加えるときは、上記の前提が崩れるため、加える前に
  //     本例外を再評価する。
  {
    bundle: 'vite-plus@1.8.0',
    package: 'cross-spawn',
    version: '7.0.6',
    ghsaIds: ['GHSA-ghv9-86vm-4v8m', 'GHSA-m6qr-m48x-3xhh', 'GHSA-w3gc-668g-rf8f'],
  },
  // minimatch 11.0.5（vite-plus の dist/editor-<ハッシュ>.js に同梱。ハッシュは vite-plus の版ごとに変わる）
  //   理由: 修正版（GHSA-cf2h-pxjq-68xw は 11.0.7。GHSA-c859-jr93-m5j4・GHSA-hqmv-qgp3-jx75 は 11.0.8。
  //     いずれも 2026-11-11 公開。日付は日本時間）は公開済みだが、同梱されたコピーには overrides が
  //     効かない。2026-12-04 に、アドバイザリの公表（2026-12-02）を受けて追加した。同日時点の最新版である
  //     vite-plus 1.8.0 も 11.0.5 を同梱しており、vite-plus の更新では解消できない（issue #322）。
  //   影響経路の評価: このチャンクを読み込むのは vp create と vp migrate だけである。vite-plus は
  //     minimatch を、ワークスペースの定義（pnpm-workspace.yaml の packages 等）のパターンとプロジェクトの
  //     パスとの照合（updateWorkspaceConfig）と、vp migrate が移行元の設定ファイルから読み取った
  //     パターン（テストの include・exclude 等）とプロジェクト内のファイルのパスとの照合に使う。
  //     本リポジトリでは、vite-plus の更新手順で vp migrate を実行し、照合するパターンは本リポジトリの
  //     設定ファイルに由来する。GHSA-cf2h-pxjq-68xw（ワイルドカードだけのパス要素を多数並べたパターンの
  //     コンパイルが要素数の 2 乗の時間を要する）と GHSA-hqmv-qgp3-jx75（大きく展開されるパターンを
  //     モジュール内のキャッシュが保持し続けてメモリが枯渇する）は、いずれも攻撃者がパターンを指定できる
  //     場合に成立するが、本リポジトリではパターンを外部から受け取らない。GHSA-c859-jr93-m5j4
  //     （minimatch.escape() の出力が、元の文字列そのもの以外にも一致する、または一致しない）は
  //     minimatch.escape() を呼び出す場合にだけ成立するが、vite-plus のコードは minimatch.escape() を
  //     呼び出さない。GAS へデプロイする成果物には含まれない。
  //   解除条件: minimatch 11.0.8 以上（または minimatch を同梱しない構成）の vite-plus へ更新した
  //     時点で削除する。
  {
    bundle: 'vite-plus@1.8.0',
    package: 'minimatch',
    version: '11.0.5',
    ghsaIds: ['GHSA-c859-jr93-m5j4', 'GHSA-cf2h-pxjq-68xw', 'GHSA-hqmv-qgp3-jx75'],
  },
];
