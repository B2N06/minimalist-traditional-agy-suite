// Obsidian Prism — Ch24 Context Guard 9 语种文案表（0 外部依赖，去 yue，非 CJK 0 汉字，含 Grill-Me Round 2 倒计时浮条）
// Modified 2026-12-14 (minimalist-traditional-agy-suite): add 9-locale Swiss handoff FSM & 5h quota escape copy (packed table).
(function (root, factory) {
  const api = factory();
  if (root) root.__agPrismContextGuardI18n = api;
  typeof window < 'u' && window && window !== root && (window.__agPrismContextGuardI18n = api);
  typeof module < 'u' && module.exports && (module.exports = api);
})(typeof globalThis < 'u' ? globalThis : typeof window < 'u' ? window : this, function () {
  'use strict';

  const LOCALE_MAP = Object.freeze(Object.assign(Object.create(null), {
    'zh-cn': 0, 'zh-sg': 0, zh: 0,
    'zh-tw': 1, 'zh-hk': 1, 'zh-mo': 1, 'zh-hant': 1,
    en: 2, ja: 3, ko: 4, es: 5, fr: 6, de: 7, tr: 8,
  }));

  const RAW = `title\t自动压缩|自動壓縮|Auto-Compact|自動圧縮|자동 압축|Autocompactar|Auto-compaction|Auto-Kompakt|Oto Sikistir
titleTip\t达到阈值后倒计时可打断 /compact，并锁住阅读位置|達到閾值後倒數計時可中斷 /compact，並鎖住閱讀位置|Runs interruptible countdown before /compact while pinning scroll|閾値到達後に中断可能なカウントダウンで閲覧位置を保ち /compact|임계치 도달 시 중단 가능한 카운트다운 후 읽기 위치 고정 /compact|Cuenta regresiva interrumpible antes de /compact fijando lectura|Compte a rebours interruptible avant /compact sans perdre la lecture|Unterbrechbarer Countdown vor /compact mit Lesepositionsschutz|Okuma konumunu koruyarak kesilebilir geri sayim ile /compact
off\t关闭|關閉|Off|オフ|끄기|Apagado|Desactive|Aus|Kapali
clearBtn\t轻量重开|輕量重開|Clean Restart|軽量リスタート|가볍게 재시작|Reinicio limpio|Reprise legere|Neustart|Temiz Baslat
clearTip\t带脱敏要点同项目开 0% 新会话（或敲 /clear）|帶脫敏要點同專案開 0% 新會話（或敲 /clear）|Fresh 0% same-project session with redacted brief (/clear)|同プロジェクトで要約引継ぎ 0% 新規会話 (/clear)|같은 프로젝트 민감정보 제거 요약 0% 새 대화 (/clear)|Nueva sesion 0% en el mismo proyecto con resumen (/clear)|Nouvelle session 0% meme projet avec resume (/clear)|Neue 0%-Sitzung im selben Projekt mit Kurzfassung (/clear)|Ayni projede temiz ozetle %0 yeni oturum (/clear)
briefHead\t【轻量重开】|【輕量重開】|[Clean Restart]|【軽量再開】|[재시작 요약]|[Reinicio]|[Reprise]|[Neustart]|[Temiz Ozet]
briefGoal\t目标|目標|Goal|目標|목표|Objetivo|Objectif|Ziel|Hedef
briefLatest\t进展|進展|Latest|最新|최근|Ultimo|Dernier|Stand|Son
briefNext\t焦点|焦點|Next|焦点|초점|Foco|Focus|Fokus|Odak
briefTail\t请直接继续。|請直接繼續。|Continue directly.|そのまま続行してください。|바로 이어서 진행해 주세요.|Continua.|Continuez.|Bitte fortfahren.|Devam edin.
countdownPrefix\t上下文已达|上下文已達|Context at|コンテキスト到達|컨텍스트 도달|Contexto al|Contexte a|Kontext bei|Baglam
countdownSuffix\t秒后自动 /compact|秒後自動 /compact|s until /compact|秒後に自動 /compact|초 후 자동 /compact|s para /compact|s avant /compact|s bis /compact|sn sonra /compact
cancelBtn\t取消|取消|Cancel|キャンセル|취소|Cancelar|Annuler|Abbrechen|Iptal
snoozeBtn\t延迟 2 分钟|延遲 2 分鐘|Snooze 2m|2分延期|2분 연기|Posponer 2m|Reporter 2m|2m schieben|2dk ertele
compactNowBtn\t立即压缩|立即壓縮|Compact now|今すぐ圧縮|지금 압축|Compactar ya|Compacter|Jetzt kompakt|Simdi sikistir
hoCompactBtn\t交接并压缩|交接並壓縮|Handoff+Compact|引継ぎ+圧縮|인계+압축|Relevo+Compact|Relais+Compact|Ubergabe+Komp.|Devir+Sikistir
hoOnlyBtn\t仅交接|僅交接|Handoff only|引継ぎのみ|인계만|Solo relevo|Relais seul|Nur Ubergabe|Yalniz devir
hoLessons\t沉淀 lessons.md|沉澱 lessons.md|lessons.md|lessons.md|lessons.md|lessons.md|lessons.md|lessons.md|lessons.md
hoDismissBtn\t稍后|稍後|Later|後で|나중에|Luego|Plus tard|Spater|Sonra
hoWorking\t处理中|處理中|Working|実行中|진행중|En curso|En cours|Lauft|Isleniyor
hoWaitWrite\t等落盘|等寫入|Wait write|書込待機|저장대기|Esperando|Attente|Warten|Bekle
hoWaitIdle\t等空闲|等空閒|Wait idle|完了待機|안정대기|Reposo|Stabilise|Ruhe|Durulma
hoDone\t已完成|已完成|Done|完了|완료|Listo|Fait|Fertig|Tamam
hoAborted\t已中止|已中止|Aborted|中断|중단|Cancelado|Annule|Stopp|Iptal
hoSecretWarn\t含密钥阻断|含金鑰阻斷|Secret blocked|機密中止|키 차단|Clave bloqueada|Secret bloque|Geheimnis stopp|Anahtar engeli
hoDraftWarn\t草稿非空|草稿非空|Draft present|下書きあり|초안 있음|Borrador activo|Brouillon actif|Entwurf aktiv|Taslak dolu
hoError\t失败|失敗|Error|エラー|오류|Error|Erreur|Fehler|Hata
hoQuotaTitle\t5h 额度将尽|5h 額度將盡|5h quota low|5h枠まもなく枯渇|5h 한도 임박|Cuota 5h baja|Quota 5h bas|5h-Limit knapp|5s kota az
hoQuotaBtn\t交接并唤起 Gemini|交接並喚起 Gemini|Handoff + Gemini|引継+Gemini|인계+Gemini|Relevo + Gemini|Relais + Gemini|Start + Gemini|Devir + Gemini
hoQuotaDirectBtn\t直接唤起 Gemini|直接喚起 Gemini|Open Gemini|Gemini起動|Gemini 실행|Abrir Gemini|Ouvrir Gemini|Gemini auf|Gemini ac
hoQuotaCopied\t交接摘要已复制|交接摘要已複製|Brief copied|コピー済|복사됨|Copiado|Copie|Kopiert|Kopyalandi
hoGeminiMissing\t未装 Gemini.exe|未裝 Gemini.exe|No Gemini.exe|Gemini.exe無|Gemini.exe 없음|Sin Gemini.exe|Sans Gemini.exe|Kein Gemini.exe|Gemini.exe yok
hoCopyBriefBtn\t复制交接摘要|複製交接摘要|Copy brief|要約コピー|요약 복사|Copiar|Copier|Kopieren|Kopyala`;

  const COPY = Object.freeze(Object.fromEntries(RAW.split('\n').map((l) => { const [k, v] = l.split('\t'); return [k, v.split('|')]; })));

  const resolveLocaleIdx = (l, d, w) => {
    const r = String((l && l !== 'auto' ? l : '') || d?.documentElement?.getAttribute?.('data-ag-cs-lang') || d?.documentElement?.getAttribute?.('data-ag-prism-lang') || w?.navigator?.language || 'en').trim().toLowerCase().replace(/_/g, '-');
    const b = r.split('-')[0];
    return LOCALE_MAP[r] ?? (/^zh-(tw|hk|mo|hant)/.test(r) ? 1 : /^zh|^yue/.test(r) ? 0 : LOCALE_MAP[b] ?? 2);
  };
  const getCopyText = (k, i) => COPY[k]?.[i] ?? COPY[k]?.[2] ?? '';

  return Object.freeze({ LOCALE_MAP, COPY, resolveLocaleIdx, getCopyText });
});
