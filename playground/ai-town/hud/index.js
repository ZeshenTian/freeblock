// FreeBlock 2.0 Observer & Controls HUD entry point (P0-P6).
// Pure ESM named export, scoped JS-injected CSS, pointer pass-through on empty space,
// full causal tracing, bilingual zh/en UI, and focus/input-safe 60fps DOM patching.

import {directory,portrait} from './directory.js';
import {townAssistant} from './town-assistant.js';
import {
  SHOP_IDS,
  buildComparisonSignature,
  buildEventsSignature,
  buildLedgerSignature,
  buildProfileSignature,
  clamp,
  findSelectedPerson,
  formatDay,
  formatEnergy,
  formatTime,
  formatYuan,
  getLedgerSummary,
  getResidentEvents,
  getResidentMemories,
  getResidentRelations,
  getResidentTraits,
  getTimePeriodLabel,
  normalizeCapacity,
  normalizeSpeed,
} from './format.js';
import { formatShopName, normalizeLang, t } from './i18n.js';
import { releaseHudStyles, retainHudStyles } from './styles.js';

let instanceCounter = 0;

function setText(el, value) {
  if (el && el.textContent !== value) {
    el.textContent = value;
  }
}

function setAttr(el, name, value) {
  if (el && el.getAttribute(name) !== value) {
    el.setAttribute(name, value);
  }
}

function setHidden(el, hidden) {
  if (el && el.hidden !== hidden) {
    el.hidden = hidden;
  }
}

function setDisabled(el, disabled) {
  if (!el) return;
  if (el.disabled !== disabled) {
    el.disabled = disabled;
  }
  setAttr(el, 'aria-disabled', disabled ? 'true' : 'false');
}

function parseClampedInt(input, min, max, fallback) {
  const parsed = Number.parseInt(String(input ?? '').trim(), 10);
  if (!Number.isFinite(parsed)) return fallback;
  return Math.round(clamp(parsed, min, max));
}

/**
 * Build static HUD shell markup once. All dynamic content is patched incrementally via refs.
 * Preserves all P0 data-ref, data-action, data-speed, and data-capacity hooks.
 * @param {string} popoverId
 * @returns {string}
 */
function buildHudTemplate(popoverId) {
  return `
    <header class="fb2-top-bar" data-ref="topBar" aria-label="小镇观察控制栏">
      <div class="fb2-pill" data-part="status-pill">
        <div class="fb2-clock-group" data-ref="clockGroup" aria-label="小镇时间">
          <svg class="fb2-icon" viewBox="0 0 16 16" fill="none" aria-hidden="true" focusable="false">
            <circle cx="8" cy="8" r="3.2" fill="#d98926"/>
            <path d="M8 1.6v1.6M8 12.8v1.6M1.6 8h1.6M12.8 8h1.6M3.5 3.5l1.1 1.1M11.4 11.4l1.1 1.1M12.5 3.5l-1.1 1.1M4.6 11.4l-1.1 1.1" stroke="#c57419" stroke-width="1.35" stroke-linecap="round"/>
          </svg>
          <span class="fb2-day" data-ref="day">第 1 天</span>
          <span class="fb2-period" data-ref="period">清晨</span>
          <time class="fb2-time" data-ref="time">07:00</time>
          <span class="fb2-ended-badge" data-ref="ended" hidden>已收盘</span>
          <button type="button" class="fb2-nextday-pill" data-action="next-day" data-ref="topNextDayBtn" hidden>下一天</button>
        </div>

        <span class="fb2-divider" aria-hidden="true"></span>

        <div class="fb2-speed-group" role="group" data-ref="speedGroup" aria-label="时间倍速">
          <button type="button" class="fb2-speed-btn" data-speed="0" aria-pressed="false">暂停</button>
          <button type="button" class="fb2-speed-btn" data-speed="1" aria-pressed="true">1×</button>
          <button type="button" class="fb2-speed-btn" data-speed="6" aria-pressed="false">6×</button>
        </div>

      </div>

      <div class="fb2-top-right">
        <button type="button" class="fb2-god-trigger" data-ref="popChip" data-action="toggle-residents"
          aria-expanded="false" aria-controls="${popoverId}-residents">
          <span class="icon-box"><svg class="fb2-icon" viewBox="0 0 16 16" fill="none" aria-hidden="true" focusable="false">
            <circle cx="6" cy="5.5" r="2.1" stroke="currentColor" stroke-width="1.4"/>
            <path d="M2.5 12.6c.4-2 1.8-3.1 3.5-3.1s3.1 1.1 3.5 3.1" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/>
            <circle cx="11" cy="6.2" r="1.6" stroke="currentColor" stroke-width="1.3"/>
            <path d="M10.4 10c1.4.2 2.5 1.1 2.9 2.6" stroke="currentColor" stroke-width="1.3" stroke-linecap="round"/>
          </svg></span>
          <span data-i18n="residents"></span>
          <span data-ref="popCount"></span>
        </button>
        <button
          type="button"
          class="fb2-god-trigger"
          data-action="toggle-god"
          aria-expanded="false"
          aria-controls="${popoverId}"
        >
          <span class="icon-box"><svg class="fb2-icon" viewBox="0 0 16 16" fill="none" aria-hidden="true" focusable="false">
            <path d="M8 1.5l1.6 3.7 3.9 1.6-3.9 1.6L8 12.1 6.4 8.4 2.5 6.8l3.9-1.6L8 1.5z" fill="currentColor"/>
            <circle cx="12.6" cy="12.4" r="1.2" fill="currentColor"/>
          </svg></span>
          <span data-ref="godTriggerLabel">上帝模式</span>
        </button>
        <button
          type="button"
          class="fb2-lang-btn"
          data-action="language"
          data-ref="langBtn"
          title="切换中英文界面"
        >EN</button>

      </div>
    </header>

    <section id="${popoverId}-residents" class="fb2-card fb2-directory" hidden aria-labelledby="${popoverId}-title">
      <div class="fb2-card-head">
        <h2 id="${popoverId}-title" data-i18n="residents"></h2>
        <button type="button" class="fb2-close-btn" data-action="close-residents">×</button>
      </div>
      <input data-ref="residentSearch" type="search" autocomplete="off">
      <div class="fb2-directory-list"></div>
      <p data-ref="noResidents" data-i18n="emptyResidents" hidden></p>
    </section>

    <div class="fb2-notice" data-ref="notice" role="status" aria-live="polite" hidden>
      <span class="fb2-notice-dot" aria-hidden="true"></span>
      <span class="fb2-notice-text" data-ref="noticeText"></span>
    </div>

    <aside class="fb2-card fb2-person-card" data-ref="personCard" aria-label="居民状态" hidden>
      <div class="fb2-card-head">
        <div data-ref="personPortrait"></div>
        <div class="fb2-person-ident">
          <div class="fb2-person-name-row">
            <button type="button" class="fb2-fold" data-action="fold" aria-expanded="true">
              <span class="fb2-person-name" data-ref="personName"></span>
              <span class="icon-box"><svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path d="M4 10l4-4 4 4" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg></span>
            </button>
            <span class="fb2-person-age" data-ref="personAge" hidden></span>
          </div>
        </div>
        <div class="fb2-head-actions">
          <button type="button" class="fb2-talk-btn" data-action="talk" data-ref="talkBtn">对话</button>
          <button type="button" class="fb2-follow-btn" data-action="toggle-follow" aria-pressed="false">跟随</button>
          <button type="button" class="fb2-close-btn" data-action="close-person" data-ref="closePersonBtn" aria-label="关闭居民卡片">×</button>
        </div>
      </div>

      <div class="fb2-person-meta-row">
        <span class="fb2-person-place" data-ref="personPlace"></span>
        <span class="fb2-job-chip" data-ref="personJob" hidden></span>
      </div>
      <div class="fb2-vitals">
        <div class="fb2-vital-box">
          <div class="fb2-vital-top">
            <span class="fb2-vital-label" data-i18n="cash">钱</span>
            <span class="fb2-vital-value is-cash" data-ref="personCash">0 元</span>
          </div>
        </div>
        <div class="fb2-vital-box">
          <div class="fb2-vital-top">
            <span class="fb2-vital-label" data-i18n="energy">精力</span>
            <span class="fb2-vital-value" data-ref="personEnergy">0</span>
          </div>
          <div class="fb2-energy-track" aria-hidden="true">
            <div class="fb2-energy-fill" data-ref="personEnergyFill" data-level="high" style="width: 0%"></div>
          </div>
        </div>
      </div>

      <dl class="fb2-facts">
        <div class="fb2-fact-row">
          <dt data-i18n="action">行动</dt>
          <dd class="fb2-action-dd">
            <span class="fb2-moving-dot" data-ref="personMoving" hidden aria-hidden="true"></span>
            <span data-ref="personAction"></span>
          </dd>
        </div>
        <div class="fb2-fact-row">
          <dt data-i18n="why">为什么</dt>
          <dd data-ref="personWhy"></dd>
        </div>
      </dl>

      <div class="fb2-tabs" role="tablist">
        <button type="button" role="tab" class="fb2-tab-btn" data-person-tab="events" aria-selected="true" data-i18n="tabEvents">动态</button>
        <button type="button" role="tab" class="fb2-tab-btn" data-person-tab="profile" aria-selected="false" data-i18n="tabProfile">档案</button>
        <button type="button" role="tab" class="fb2-tab-btn" data-person-tab="intervene" aria-selected="false" data-i18n="tabIntervene">干预</button>
      </div>

      <section class="fb2-events-section" data-person-panel="events" aria-label="居民今日事件">
        <ul class="fb2-events-list" data-ref="eventsList"></ul>
        <p class="fb2-events-empty" data-ref="eventsEmpty" data-i18n="eventsEmpty" hidden>今天还没有记录</p>
      </section>

      <section class="fb2-panel-body" data-person-panel="profile" hidden>
        <dl class="fb2-facts">
        <div class="fb2-fact-row">
          <dt data-i18n="goal">愿望</dt>
          <dd data-ref="personGoal"></dd>
        </div>
        </dl>
        <div class="fb2-subblock">
          <h3 class="fb2-section-title" data-i18n="memoriesTitle">个人记忆</h3>
          <ul class="fb2-memory-list" data-ref="memoriesList"></ul>
          <p class="fb2-empty-note" data-ref="memoriesEmpty" data-i18n="memoriesEmpty" hidden>暂无个人记忆</p>
        </div>

        <div class="fb2-subblock">
          <h3 class="fb2-section-title" data-i18n="traitsTitle">性格与倾向</h3>
          <div class="fb2-trait-grid" data-ref="traitsList"></div>
          <p class="fb2-empty-note" data-ref="traitsEmpty" data-i18n="traitsEmpty" hidden>暂无性格数据</p>
        </div>

        <div class="fb2-subblock">
          <h3 class="fb2-section-title" data-i18n="relationsTitle">人际信任</h3>
          <ul class="fb2-rel-list" data-ref="relationsList"></ul>
          <p class="fb2-empty-note" data-ref="relationsEmpty" data-i18n="relationsEmpty" hidden>暂无互动记录</p>
        </div>
      </section>

      <section class="fb2-panel-body" data-person-panel="intervene" hidden>
        <div class="fb2-subblock">
          <span class="fb2-god-label" data-i18n="grantLabel">镇库拨款</span>
          <div class="fb2-form-row">
            <input type="number" class="fb2-input" data-ref="grantInput" min="1" max="50" step="1" value="10" aria-label="Grant amount">
            <button type="button" class="fb2-apply-btn" data-action="intervene-grant" data-i18n="grantBtn">拨款</button>
          </div>
        </div>

        <div class="fb2-subblock">
          <span class="fb2-god-label" data-i18n="socialAdjustLabel">社交倾向</span>
          <div class="fb2-btn-grid cols-5" role="group">
            <button type="button" class="fb2-action-btn" data-social-val="1" aria-pressed="false">1</button>
            <button type="button" class="fb2-action-btn" data-social-val="2" aria-pressed="false">2</button>
            <button type="button" class="fb2-action-btn" data-social-val="3" aria-pressed="false">3</button>
            <button type="button" class="fb2-action-btn" data-social-val="4" aria-pressed="false">4</button>
            <button type="button" class="fb2-action-btn" data-social-val="5" aria-pressed="false">5</button>
          </div>
        </div>

        <div class="fb2-subblock">
          <span class="fb2-god-label" data-i18n="trustAdjustLabel">定向信任</span>
          <div class="fb2-form-row">
            <select class="fb2-select" data-ref="trustTarget" aria-label="Trust target"></select>
            <input type="number" class="fb2-input" data-ref="trustInput" min="-5" max="5" step="1" value="2" aria-label="Trust value">
            <button type="button" class="fb2-apply-btn" data-action="intervene-trust" data-i18n="apply">应用</button>
          </div>
        </div>

        <div class="fb2-subblock">
          <span class="fb2-god-label" data-i18n="choicesLabel">重大选择</span>
          <div class="fb2-form-row">
            <select class="fb2-select" data-ref="choiceShop" aria-label="Choice shop"></select>
            <select class="fb2-select" data-ref="choiceTarget" aria-label="Choice target"></select>
          </div>
          <div class="fb2-btn-grid cols-2">
            <button type="button" class="fb2-action-btn" data-action="choice-start" data-i18n="choiceStart">创业</button>
            <button type="button" class="fb2-action-btn" data-action="choice-quit" data-i18n="choiceQuit">辞职</button>
            <button type="button" class="fb2-action-btn" data-action="choice-move" data-i18n="choiceMove">搬家</button>
            <button type="button" class="fb2-action-btn" data-action="choice-bond" data-ref="choiceBondBtn" data-i18n="choiceBond">结伴</button>
          </div>
        </div>
      </section>
    </aside>

    <section
      id="${popoverId}"
      class="fb2-card fb2-god-popover"
      data-ref="godPopover"
      aria-label="上帝模式"
      hidden
    >
      <div class="fb2-card-head">
        <div class="fb2-scope">
          <h2 class="fb2-popover-title" data-i18n="godModeTitle">上帝模式</h2>

        </div>
        <button type="button" class="fb2-close-btn" data-action="close-god" data-ref="closeGodBtn" aria-label="关闭上帝模式">×</button>
      </div>

      <div class="fb2-tabs" role="tablist">
        <button type="button" role="tab" class="fb2-tab-btn" data-god-tab="intervene" aria-selected="true" data-i18n="townTab">干预</button>
        <button type="button" role="tab" class="fb2-tab-btn" data-god-tab="ledger" aria-selected="false" data-i18n="tabLedger">账本</button>
        <button type="button" role="tab" class="fb2-tab-btn" data-god-tab="control" aria-selected="false" data-i18n="tabControl">实验</button>
      </div>

      <div class="fb2-panel-body" data-god-panel="control" hidden>
        <div class="fb2-god-group">
          <div class="fb2-god-label-row">
            <span class="fb2-god-label" data-i18n="replayLabel">每店岗位</span>
            <span class="fb2-replay-tag" data-i18n="replayTag">从第一天清晨重演</span>
          </div>
          <div class="fb2-cap-grid" role="group" aria-label="每店岗位设置">
            <button type="button" class="fb2-cap-btn" data-capacity="1" aria-pressed="false" data-i18n="slot1">每店 1 岗</button>
            <button type="button" class="fb2-cap-btn" data-capacity="2" aria-pressed="true" data-i18n="slot2">每店 2 岗</button>
          </div>
        </div>

        <div class="fb2-god-actions">
          <button type="button" class="fb2-action-btn is-primary" data-action="compare" data-ref="compareBtn">比较今天</button>
          <button type="button" class="fb2-action-btn" data-action="restore" data-ref="godRestoreBtn" data-i18n="restore" disabled title="修改岗位后可恢复原局">恢复原局</button>
        </div>

        <div class="fb2-god-group">
          <span class="fb2-section-title" data-i18n="sessionTitle">小镇进度</span>
          <div class="fb2-session-actions">
            <button type="button" class="fb2-action-btn" data-action="finish" data-ref="finishBtn" data-i18n="finishDay">收盘</button>
            <button type="button" class="fb2-action-btn is-amber" data-action="next-day" data-ref="nextDayBtn" data-i18n="nextDay" disabled>下一天</button>
            <button type="button" class="fb2-action-btn" data-action="undo" data-ref="undoBtn" data-i18n="undo" disabled>撤回</button>
            <button type="button" class="fb2-action-btn" data-action="legacy" data-ref="legacyBtn" data-i18n="legacy">家谱</button>
          </div>
          <div class="fb2-session-actions">
            <button type="button" class="fb2-action-btn" data-action="save" data-ref="saveBtn" data-i18n="save">保存</button>
            <button type="button" class="fb2-action-btn" data-action="load" data-ref="loadBtn" data-i18n="load" disabled>读档</button>
            <button type="button" class="fb2-action-btn is-danger" data-action="reset-arm" data-ref="resetArmBtn" data-i18n="reset">重开</button>
          </div>
          <div class="fb2-reset-confirm" data-ref="resetConfirmBox" hidden>
            <span class="fb2-reset-msg" data-i18n="resetPrompt">确认清空进度重开？</span>
            <div class="fb2-btn-grid cols-2">
              <button type="button" class="fb2-action-btn is-danger-solid" data-action="reset-confirm" data-i18n="resetConfirm">确认重开</button>
              <button type="button" class="fb2-action-btn" data-action="reset-cancel" data-i18n="cancel">取消</button>
            </div>
          </div>
        </div>
      </div>

      <div class="fb2-panel-body" data-god-panel="intervene">
        <div class="fb2-god-group">
          <span class="fb2-section-title" data-i18n="assistant"></span>
          <form class="fb2-command">
            <input type="text" maxlength="160" autocomplete="off" required>
            <button type="submit" data-i18n="preview"></button>
          </form>
          <div class="fb2-answer" hidden><span role="status"></span><button type="button" data-i18n="confirmPolicy"></button></div>
        </div>
        <div class="fb2-god-group">
          <div class="fb2-god-label-row">
            <span class="fb2-god-label" data-i18n="liveCapLabel">实时岗位</span>
            <span class="fb2-replay-tag" data-i18n="liveCapTag">下轮招聘生效</span>
          </div>
          <div class="fb2-cap-grid" role="group">
            <button type="button" class="fb2-cap-btn" data-live-capacity="1" aria-pressed="false" data-i18n="liveCap1">1 岗</button>
            <button type="button" class="fb2-cap-btn" data-live-capacity="2" aria-pressed="true" data-i18n="liveCap2">2 岗</button>
          </div>
        </div>

        <div class="fb2-god-group">
          <span class="fb2-god-label" data-i18n="shopWageLabel">店铺日薪</span>
          <div class="fb2-form-row">
            <select class="fb2-select" data-ref="wageShop" aria-label="Shop"></select>
            <input type="number" class="fb2-input" data-ref="wageInput" min="1" max="40" step="1" value="12" aria-label="Wage">
            <button type="button" class="fb2-apply-btn" data-action="intervene-wage" data-i18n="apply">应用</button>
          </div>
        </div>

        <div class="fb2-god-group">
          <span class="fb2-section-title" data-i18n="policyTitle">小镇经济政策</span>
          <div class="fb2-form-row">
            <span class="fb2-form-label" data-i18n="priceLabel">早餐价</span>
            <input type="number" class="fb2-input" data-ref="priceInput" min="2" max="10" step="1" value="3" aria-label="Meal price">
            <button type="button" class="fb2-apply-btn" data-action="intervene-price" data-i18n="apply">应用</button>
          </div>
          <div class="fb2-form-row">
            <span class="fb2-form-label" data-i18n="taxLabel">税率</span>
            <input type="number" class="fb2-input" data-ref="taxInput" min="0" max="50" step="1" value="0" aria-label="Tax rate">
            <span class="fb2-unit">%</span>
            <button type="button" class="fb2-apply-btn" data-action="intervene-tax" data-i18n="apply">应用</button>
          </div>
          <div class="fb2-form-row">
            <span class="fb2-form-label" data-i18n="dailyAid">补贴</span>
            <input type="number" class="fb2-input" data-ref="subsidyInput" min="0" max="5" step="1" value="0" aria-label="Subsidy">
            <span class="fb2-unit" data-i18n="perPersonUnit">/人</span>
            <button type="button" class="fb2-apply-btn" data-action="intervene-subsidy" data-i18n="apply">应用</button>
          </div>
          <small class="fb2-policy-note" data-i18n="aidEffect"></small>
        </div>

        <div class="fb2-god-actions">
          <button type="button" class="fb2-action-btn" data-action="undo" data-ref="interveneUndoBtn" data-i18n="undo" disabled>撤回</button>
        </div>
      </div>

      <div class="fb2-panel-body" data-god-panel="ledger" hidden>
        <div class="fb2-kpi-grid">
          <div class="fb2-kpi-box">
            <span class="fb2-kpi-label" data-i18n="treasuryLabel">镇库</span>
            <span class="fb2-kpi-val" data-ref="ledgerTreasury">—</span>
          </div>
          <div class="fb2-kpi-box">
            <span class="fb2-kpi-label" data-i18n="residentsTotalLabel">居民总额</span>
            <span class="fb2-kpi-val" data-ref="ledgerResidents">0 元</span>
          </div>
          <div class="fb2-kpi-box">
            <span class="fb2-kpi-label" data-i18n="shopsTotalLabel">店铺总额</span>
            <span class="fb2-kpi-val" data-ref="ledgerShopsTotal">0 元</span>
          </div>
        </div>

        <div class="fb2-policy-pills" data-ref="ledgerPolicies" hidden></div>

        <div class="fb2-subblock">
          <h3 class="fb2-section-title" data-i18n="shopsTitle">三店经营</h3>
          <div class="fb2-shop-list" data-ref="ledgerShopsList"></div>
        </div>

        <div class="fb2-subblock">
          <h3 class="fb2-section-title" data-i18n="ledgerTitle">近期账目</h3>
          <ul class="fb2-ledger-list" data-ref="ledgerTransfersList"></ul>
          <p class="fb2-empty-note" data-ref="ledgerTransfersEmpty" data-i18n="ledgerEmpty" hidden>暂无资金流水</p>
        </div>
      </div>
    </section>

    <section class="fb2-card fb2-compare-card" data-ref="compareCard" aria-label="今天对比结果" hidden>
      <div class="fb2-compare-head">
        <div class="fb2-compare-left">
          <h2 class="fb2-compare-title" data-ref="compareTitle">今天对比</h2>
          <span class="fb2-replay-tag" data-ref="compareHint" hidden>比较下一天结束</span>
        </div>
        <div class="fb2-compare-head-actions">
          <button type="button" class="fb2-mini-btn" data-action="restore" data-ref="compareRestoreBtn" data-i18n="restore" hidden>恢复原局</button>
          <button type="button" class="fb2-mini-btn" data-action="dismiss-comparison" data-i18n="dismissCompare">关闭对比</button>
        </div>
      </div>
      <div class="fb2-compare-rows" data-ref="compareRows"></div>
    </section>

    <div class="fb2-hint" data-ref="hint" role="status" aria-live="polite">
      <span data-i18n="hintText">点击小镇居民查看打算</span>
      <button type="button" data-action="watch-ada" data-i18n="watchAda">跟随阿达 →</button>
    </div>
  `;
}

/**
 * Populate an expandable causal-chain container with steps from full frame.events.
 * @param {Document} doc
 * @param {HTMLElement} listEl
 * @param {Array<object>} chain
 */
function renderCausalSteps(doc, listEl, chain) {
  listEl.textContent = '';
  for (let i = 0; i < chain.length; i += 1) {
    const step = chain[i];
    const li = doc.createElement('li');
    li.className = 'fb2-trace-step';
    if (step.isPolicy) li.setAttribute('data-policy', 'true');

    if (step.dayTag) {
      const daySpan = doc.createElement('span');
      daySpan.className = 'fb2-day-tag';
      daySpan.textContent = step.dayTag;
      li.appendChild(daySpan);
    }

    if (step.time) {
      const timeSpan = doc.createElement('span');
      timeSpan.className = 'fb2-event-time';
      timeSpan.textContent = step.time;
      li.appendChild(timeSpan);
    }

    if (step.kindLabel) {
      const kindSpan = doc.createElement('span');
      kindSpan.className = 'fb2-trace-kind';
      kindSpan.textContent = step.kindLabel;
      li.appendChild(kindSpan);
    }

    const textSpan = doc.createElement('span');
    textSpan.className = 'fb2-event-text';
    textSpan.textContent = step.text;
    li.appendChild(textSpan);

    if (step.amountText) {
      const amtSpan = doc.createElement('span');
      amtSpan.className = 'fb2-event-amount';
      amtSpan.textContent = step.amountText;
      li.appendChild(amtSpan);
    }

    if (step.deltaText) {
      const deltaSpan = doc.createElement('span');
      deltaSpan.className = 'fb2-event-delta';
      deltaSpan.textContent = step.deltaText;
      li.appendChild(deltaSpan);
    }

    listEl.appendChild(li);
  }
}

/**
 * Create a reusable event row with expandable full causal trace.
 * @param {Document} doc
 * @param {'resident' | 'ledger'} scope
 */
function createEventRow(doc, scope) {
  const li = doc.createElement('li');
  li.className = 'fb2-event-item';
  li.setAttribute('data-trace-scope', scope);

  const main = doc.createElement('div');
  main.className = 'fb2-event-main';

  const dayEl = doc.createElement('span');
  dayEl.className = 'fb2-day-tag';
  dayEl.hidden = true;

  const timeEl = doc.createElement('span');
  timeEl.className = 'fb2-event-time';

  const textEl = doc.createElement('span');
  textEl.className = 'fb2-event-text';

  const amountEl = doc.createElement('span');
  amountEl.className = 'fb2-event-amount';
  amountEl.hidden = true;

  main.append(dayEl, timeEl, textEl, amountEl);

  const policyEl = doc.createElement('div');
  policyEl.className = 'fb2-event-policy';
  policyEl.hidden = true;

  const meta = doc.createElement('div');
  meta.className = 'fb2-event-meta';
  meta.hidden = true;

  const causeEl = doc.createElement('div');
  causeEl.className = 'fb2-event-cause';
  causeEl.hidden = true;

  const deltaEl = doc.createElement('span');
  deltaEl.className = 'fb2-event-delta';
  deltaEl.hidden = true;

  const traceBtn = doc.createElement('button');
  traceBtn.type = 'button';
  traceBtn.className = 'fb2-trace-btn';
  traceBtn.setAttribute('data-action', 'toggle-trace');
  traceBtn.setAttribute('data-trace-scope', scope);
  traceBtn.hidden = true;

  meta.append(causeEl, deltaEl, traceBtn);

  const traceBox = doc.createElement('div');
  traceBox.className = 'fb2-trace-box';
  traceBox.setAttribute('data-role', 'trace-box');
  traceBox.hidden = true;

  const traceTitle = doc.createElement('div');
  traceTitle.className = 'fb2-section-title';

  const traceList = doc.createElement('ol');
  traceList.className = 'fb2-trace-list';

  traceBox.append(traceTitle, traceList);
  li.append(main, policyEl, meta, traceBox);

  return { li, dayEl, timeEl, textEl, amountEl, policyEl, meta, causeEl, deltaEl, traceBtn, traceBox, traceTitle, traceList };
}

/**
 * Create a comparison row element with cached child references.
 * @param {Document} doc
 */
function createComparisonRow(doc) {
  const article = doc.createElement('article');
  article.className = 'fb2-compare-row';

  const top = doc.createElement('div');
  top.className = 'fb2-compare-row-top';

  const left = doc.createElement('div');
  left.className = 'fb2-compare-left';

  const capTag = doc.createElement('span');
  capTag.className = 'fb2-cap-tag';

  const nameEl = doc.createElement('span');
  nameEl.className = 'fb2-compare-name';

  const currentChip = doc.createElement('span');
  currentChip.className = 'fb2-current-chip';
  currentChip.textContent = '当前';
  currentChip.hidden = true;

  left.append(capTag, nameEl, currentChip);

  const metrics = doc.createElement('div');
  metrics.className = 'fb2-compare-metrics';

  const cashEl = doc.createElement('span');
  const wagesEl = doc.createElement('span');
  wagesEl.className = 'fb2-compare-wages';

  metrics.append(cashEl, wagesEl);
  top.append(left, metrics);

  const summaryEl = doc.createElement('p');
  summaryEl.className = 'fb2-compare-summary';

  article.append(top, summaryEl);
  return { article, capTag, nameEl, currentChip, cashEl, wagesEl, summaryEl };
}

/**
 * Sync <select> options only when option list changes, preserving current valid selection.
 * @param {Document} doc
 * @param {HTMLSelectElement} selectEl
 * @param {Array<{ value: string, label: string }>} options
 * @param {string} prevSig
 * @returns {string}
 */
function syncSelectOptions(doc, selectEl, options, prevSig) {
  let sig = String(options.length);
  for (let i = 0; i < options.length; i += 1) {
    sig += `|${options[i].value}:${options[i].label}`;
  }
  if (sig === prevSig) return prevSig;

  const currentVal = selectEl.value;
  selectEl.textContent = '';
  for (let i = 0; i < options.length; i += 1) {
    const opt = doc.createElement('option');
    opt.value = options[i].value;
    opt.textContent = options[i].label;
    selectEl.appendChild(opt);
  }
  if (options.some((o) => o.value === currentVal)) {
    selectEl.value = currentVal;
  } else if (options.length > 0) {
    selectEl.value = options[0].value;
  }
  return sig;
}

/**
 * Mount the FreeBlock 2.0 Observer & Controls HUD into a layered container.
 * @param {HTMLElement} container
 * @param {{ onCommand?: (command: object) => void|boolean, residentStyle?: Function }} [options]
 * @returns {{ render: (frame: object, ui: object) => void, destroy: () => void, dismissOverlay: () => boolean }}
 */
export function mountHud(container, { onCommand, residentStyle } = {}) {
  if (!container || typeof container.appendChild !== 'function') {
    throw new TypeError('mountHud requires a valid DOM container element.');
  }

  const emit = typeof onCommand === 'function' ? onCommand : () => {};
  const doc = container.ownerDocument || document;
  const win = doc.defaultView || window;

  retainHudStyles(doc);

  let restoredContainerPosition = null;
  if (win && typeof win.getComputedStyle === 'function') {
    const computed = win.getComputedStyle(container);
    if (computed && computed.position === 'static') {
      restoredContainerPosition = container.style.position;
      container.style.position = 'relative';
    }
  }

  instanceCounter += 1;
  const popoverId = `fb2-god-popover-${instanceCounter}`;

  const root = doc.createElement('div');
  root.setAttribute('data-fb2-hud', String(instanceCounter));
  root.innerHTML = buildHudTemplate(popoverId);
  container.appendChild(root);

  const q = (selector) => root.querySelector(selector);
  const refs = {
    topBar: q('[data-ref="topBar"]'),
    clockGroup: q('[data-ref="clockGroup"]'),
    speedGroup: q('[data-ref="speedGroup"]'),
    popChip: q('[data-ref="popChip"]'),
    day: q('[data-ref="day"]'),
    period: q('[data-ref="period"]'),
    time: q('[data-ref="time"]'),
    ended: q('[data-ref="ended"]'),
    topNextDayBtn: q('[data-ref="topNextDayBtn"]'),
    popCount: q('[data-ref="popCount"]'),
    langBtn: q('[data-ref="langBtn"]'),
    godTrigger: q('[data-action="toggle-god"]'),
    godTriggerLabel: q('[data-ref="godTriggerLabel"]'),

    notice: q('[data-ref="notice"]'),
    noticeText: q('[data-ref="noticeText"]'),
    godPopover: q('[data-ref="godPopover"]'),
    closeGodBtn: q('[data-ref="closeGodBtn"]'),
    compareBtn: q('[data-ref="compareBtn"]'),
    godRestoreBtn: q('[data-ref="godRestoreBtn"]'),
    finishBtn: q('[data-ref="finishBtn"]'),
    nextDayBtn: q('[data-ref="nextDayBtn"]'),
    undoBtn: q('[data-ref="undoBtn"]'),
    interveneUndoBtn: q('[data-ref="interveneUndoBtn"]'),
    saveBtn: q('[data-ref="saveBtn"]'),
    loadBtn: q('[data-ref="loadBtn"]'),
    legacyBtn: q('[data-ref="legacyBtn"]'),
    resetArmBtn: q('[data-ref="resetArmBtn"]'),
    resetConfirmBox: q('[data-ref="resetConfirmBox"]'),
    wageShop: q('[data-ref="wageShop"]'),
    wageInput: q('[data-ref="wageInput"]'),
    priceInput: q('[data-ref="priceInput"]'),
    taxInput: q('[data-ref="taxInput"]'),
    subsidyInput: q('[data-ref="subsidyInput"]'),
    ledgerTreasury: q('[data-ref="ledgerTreasury"]'),
    ledgerResidents: q('[data-ref="ledgerResidents"]'),
    ledgerShopsTotal: q('[data-ref="ledgerShopsTotal"]'),
    ledgerPolicies: q('[data-ref="ledgerPolicies"]'),
    ledgerShopsList: q('[data-ref="ledgerShopsList"]'),
    ledgerTransfersList: q('[data-ref="ledgerTransfersList"]'),
    ledgerTransfersEmpty: q('[data-ref="ledgerTransfersEmpty"]'),
    personCard: q('[data-ref="personCard"]'),
    fold: q('[data-action="fold"]'),
    personName: q('[data-ref="personName"]'),
    personAge: q('[data-ref="personAge"]'),
    personPlace: q('[data-ref="personPlace"]'),
    personJob: q('[data-ref="personJob"]'),
    talkBtn: q('[data-ref="talkBtn"]'),
    followBtn: q('[data-action="toggle-follow"]'),
    closePersonBtn: q('[data-ref="closePersonBtn"]'),
    personCash: q('[data-ref="personCash"]'),
    personEnergy: q('[data-ref="personEnergy"]'),
    personEnergyFill: q('[data-ref="personEnergyFill"]'),
    personMoving: q('[data-ref="personMoving"]'),
    personAction: q('[data-ref="personAction"]'),
    personWhy: q('[data-ref="personWhy"]'),
    personGoal: q('[data-ref="personGoal"]'),
    eventsList: q('[data-ref="eventsList"]'),
    eventsEmpty: q('[data-ref="eventsEmpty"]'),
    memoriesList: q('[data-ref="memoriesList"]'),
    memoriesEmpty: q('[data-ref="memoriesEmpty"]'),
    traitsList: q('[data-ref="traitsList"]'),
    traitsEmpty: q('[data-ref="traitsEmpty"]'),
    relationsList: q('[data-ref="relationsList"]'),
    relationsEmpty: q('[data-ref="relationsEmpty"]'),
    grantInput: q('[data-ref="grantInput"]'),
    trustTarget: q('[data-ref="trustTarget"]'),
    trustInput: q('[data-ref="trustInput"]'),
    choiceShop: q('[data-ref="choiceShop"]'),
    choiceTarget: q('[data-ref="choiceTarget"]'),
    choiceBondBtn: q('[data-ref="choiceBondBtn"]'),
    compareCard: q('[data-ref="compareCard"]'),
    compareTitle: q('[data-ref="compareTitle"]'),
    compareHint: q('[data-ref="compareHint"]'),
    compareRestoreBtn: q('[data-ref="compareRestoreBtn"]'),
    compareRows: q('[data-ref="compareRows"]'),
    hint: q('[data-ref="hint"]'),
  };

  const speedButtons = Array.from(root.querySelectorAll('[data-speed]'));
  const capacityButtons = Array.from(root.querySelectorAll('[data-capacity]'));
  const liveCapacityButtons = Array.from(root.querySelectorAll('[data-live-capacity]'));
  const socialButtons = Array.from(root.querySelectorAll('[data-social-val]'));
  const godTabButtons = Array.from(root.querySelectorAll('[data-god-tab]'));
  const godPanels = Array.from(root.querySelectorAll('[data-god-panel]'));
  const personTabButtons = Array.from(root.querySelectorAll('[data-person-tab]'));
  const personPanels = Array.from(root.querySelectorAll('[data-person-panel]'));
  const i18nNodes = Array.from(root.querySelectorAll('[data-i18n]'));

  // Internal HUD state independent of per-frame render() calls.
  let destroyed = false;
  let godOpen = false;
  let godTab = 'intervene';
  const residents=q('.fb2-directory');
  const search=q('[data-ref=residentSearch]');
  const updateResidents=directory(root,residentStyle);
  let directoryOpen=false;
  let personTab = 'events';
  let resetArmed = false;
  let currentLang = 'zh';
  let lastLangApplied = '';
  let lastFollow = false;
  let lastDay = null;
  let lastResidentRowCount = 0;
  let lastSelectedId = null;
  let lastSelectedJob = null;
  let lastEventsSig = '';
  let lastProfileSig = '';
  let lastLedgerSig = '';
  let lastComparisonSig = '';
  let lastShopOptsSig = '';
  let lastChoiceShopOptsSig = '';
  let lastPeerOptsSig = '';
  let lastChoicePeerOptsSig = '';
  let lastSyncedWageKey = '';
  let lastSyncedPrice = null;
  let lastSyncedTax = null;
  let lastSyncedSubsidy = null;
  let latestFrame = {};
  let latestUi = {};
  const assistant=townAssistant(root,emit,()=>latestFrame);
  function setDirectory(open) {
    if(open) setGodOpen(false);
    directoryOpen=open;
    setHidden(residents,!open);
    setAttr(refs.popChip,'aria-expanded',String(open));
    if(open) updateResidents(latestFrame.people||[],lastSelectedId,currentLang);
  }

  const expandedResidentTraces = new Set();
  const expandedLedgerTraces = new Set();
  const eventRowPool = new Map();
  const ledgerRowPool = new Map();
  const compareRowPool = [];

  function foldPerson(folded) {
    setAttr(refs.fold, 'aria-expanded', String(!folded));
    setAttr(refs.fold, 'title', t(currentLang, folded ? 'expand' : 'fold'));
  }

  function setResetArmed(next) {
    resetArmed = Boolean(next);
    setHidden(refs.resetConfirmBox, !resetArmed);
    setHidden(refs.resetArmBtn, resetArmed);
    if (resetArmed) q('[data-action="reset-cancel"]').focus();
  }

  function setGodOpen(nextOpen) {
    if(nextOpen) {setDirectory(false);setGodTab('intervene');}
    else assistant.clear();
    godOpen = Boolean(nextOpen);
    setHidden(refs.godPopover, !godOpen);
    setAttr(refs.godTrigger, 'aria-expanded', godOpen ? 'true' : 'false');
    if (!godOpen) setResetArmed(false);
  }

  function setGodTab(nextTab) {
    if(nextTab!==godTab) assistant.clear();
    godTab = nextTab;
    for (let i = 0; i < godTabButtons.length; i += 1) {
      const btn = godTabButtons[i];
      setAttr(btn, 'aria-selected', btn.getAttribute('data-god-tab') === godTab ? 'true' : 'false');
    }
    for (let i = 0; i < godPanels.length; i += 1) {
      const panel = godPanels[i];
      setHidden(panel, panel.getAttribute('data-god-panel') !== godTab);
    }
    if (godTab !== 'control') setResetArmed(false);
  }

  function setPersonTab(nextTab) {
    personTab = nextTab;
    for (let i = 0; i < personTabButtons.length; i += 1) {
      const btn = personTabButtons[i];
      setAttr(btn, 'aria-selected', btn.getAttribute('data-person-tab') === personTab ? 'true' : 'false');
    }
    for (let i = 0; i < personPanels.length; i += 1) {
      const panel = personPanels[i];
      setHidden(panel, panel.getAttribute('data-person-panel') !== personTab);
    }
  }

  function applyStaticTranslations(lang) {
    if (lang === lastLangApplied) return;
    lastLangApplied = lang;
    foldPerson(refs.fold.getAttribute('aria-expanded') === 'false');
    const fields = {
      grantInput:'grantAmount', trustTarget:'targetLabel', trustInput:'trustValue',
      choiceShop:'shopLabel', choiceTarget:'targetLabel', wageShop:'shopLabel',
      wageInput:'wageLabel', priceInput:'priceLabel', taxInput:'taxLabel', subsidyInput:'subsidyLabel',
    };
    for (const [ref,key] of Object.entries(fields)) setAttr(refs[ref], 'aria-label', t(lang,key));
    setAttr(q('[data-person-panel="events"]'), 'aria-label', t(lang,'todayEvents'));
    setAttr(q('[data-god-panel="control"] .fb2-cap-grid'), 'aria-label', t(lang,'replayLabel'));

    for (let i = 0; i < i18nNodes.length; i += 1) {
      const node = i18nNodes[i];
      const key = node.getAttribute('data-i18n');
      if (key) setText(node, t(lang, key));
    }

    setAttr(refs.topBar, 'aria-label', t(lang, 'topBarLabel'));
    setAttr(refs.clockGroup, 'aria-label', t(lang, 'clockLabel'));
    setAttr(refs.speedGroup, 'aria-label', t(lang, 'speedGroupLabel'));
    setAttr(search,'aria-label',t(lang,'searchResidents'));
    setAttr(search,'placeholder',t(lang,'searchResidents'));
    setAttr(q('[data-action=close-residents]'),'aria-label',t(lang,'closeResidents'));
    assistant.translate(lang);
    setAttr(refs.personCard, 'aria-label', t(lang, 'personCardLabel'));
    setAttr(refs.godPopover, 'aria-label', t(lang, 'godMode'));
    setAttr(refs.closePersonBtn, 'aria-label', t(lang, 'closePersonLabel'));
    setAttr(refs.closeGodBtn, 'aria-label', t(lang, 'closeGodLabel'));
    setAttr(refs.langBtn, 'title', t(lang, 'langToggleTitle'));
    setAttr(refs.notice, 'aria-label', t(lang, 'noticeLabel'));

    setText(refs.langBtn, t(lang, 'langToggleLabel'));
    setText(refs.godTriggerLabel, t(lang, 'godMode'));
    setText(refs.ended, t(lang, 'ended'));
    setText(refs.topNextDayBtn, t(lang, 'nextDay'));
    setText(refs.talkBtn, t(lang, 'talk'));
  }

  function syncInputValue(inputEl, nextValue) {
    if (!inputEl || doc.activeElement === inputEl) return;
    const str = String(nextValue);
    if (inputEl.value !== str) {
      inputEl.value = str;
    }
  }

  function handleChange(event) {
    if (destroyed) return;
    if (event.target === refs.wageShop) {
      const shopId = refs.wageShop.value;
      const shop = latestFrame.shops && latestFrame.shops[shopId];
      if (shop && Number.isFinite(shop.wage)) {
        lastSyncedWageKey = `${shopId}:${shop.wage}`;
        syncInputValue(refs.wageInput, shop.wage);
      }
    }
  }

  function handleClick(event) {
    if (destroyed) return;
    const el = event.target instanceof Element ? event.target : null;
    if (!el) return;

    const btn = el.closest('button');
    if (btn && root.contains(btn)) {
      if (btn.disabled) return;

      const speedAttr = btn.getAttribute('data-speed');
      if (speedAttr !== null) {
        emit({ type: 'speed', value: normalizeSpeed(Number.parseInt(speedAttr, 10)) });
        return;
      }

      const capAttr = btn.getAttribute('data-capacity');
      if (capAttr !== null) {
        emit({ type: 'replay', capacity: normalizeCapacity(Number.parseInt(capAttr, 10)) });
        return;
      }

      const liveCapAttr = btn.getAttribute('data-live-capacity');
      if (liveCapAttr !== null) {
        assistant.clear();
        emit({
          type: 'intervene',
          kind: 'capacity',
          value: normalizeCapacity(Number.parseInt(liveCapAttr, 10)),
        });
        return;
      }

      const godTabAttr = btn.getAttribute('data-god-tab');
      if (godTabAttr) {
        setGodTab(godTabAttr);
        return;
      }

      const personTabAttr = btn.getAttribute('data-person-tab');
      if (personTabAttr) {
        setPersonTab(personTabAttr);
        return;
      }

      const socialAttr = btn.getAttribute('data-social-val');
      if (socialAttr !== null && lastSelectedId) {
        emit({
          type: 'intervene',
          kind: 'social',
          id: lastSelectedId,
          value: parseClampedInt(socialAttr, 1, 5, 3),
        });
        return;
      }

      const action = btn.getAttribute('data-action');
      if(action?.startsWith('intervene-')||action==='undo'||action==='load'||action==='reset-confirm') assistant.clear();
      if (action === 'toggle-trace') {
        const row = btn.closest('.fb2-event-item');
        const key = row ? row.getAttribute('data-event-key') : null;
        const scope = btn.getAttribute('data-trace-scope');
        if (key) {
          const set = scope === 'ledger' ? expandedLedgerTraces : expandedResidentTraces;
          if (set.has(key)) set.delete(key);
          else set.add(key);
          render(latestFrame, latestUi);
        }
        return;
      }
      if (action === 'fold') {
        foldPerson(btn.getAttribute('aria-expanded') === 'true');
        return;
      }
      if (action === 'watch-ada') {
        emit({ type: 'select', id: 'Ada' });
        emit({ type: 'follow', enabled: true });
        return;
      }
      if (action === 'language') {
        emit({ type: 'language' });
        return;
      }
      if (action==='toggle-residents'||action==='close-residents') {
        if(latestUi.comparison?.length) emit({type:'dismissComparison'});
        setDirectory(!directoryOpen && action==='toggle-residents');
        if(!directoryOpen) refs.popChip.focus();
        else if(event.detail===0) search.focus();
        return;
      }
      if (btn.hasAttribute('data-resident')) {
        setDirectory(false);
        foldPerson(false);
        emit({type:'select',id:btn.dataset.resident});
        emit({type:'follow',enabled:true});
        requestAnimationFrame(()=>refs.fold.focus({preventScroll:true}));
        return;
      }
      if (action === 'toggle-god') {
        if (latestUi.comparison?.length) {
          dismissOverlay();
          return;
        }
        setGodOpen(!godOpen);
        if (godOpen && event.detail === 0) q('[data-god-tab][aria-selected="true"]').focus();
        return;
      }
      if (action === 'close-god') {
        setGodOpen(false);
        refs.godTrigger.focus();
        return;
      }
      if (action === 'talk') {
        if (lastSelectedId) emit({ type: 'talk' });
        return;
      }
      if (action === 'toggle-follow') {
        emit({ type: 'follow', enabled: !lastFollow });
        return;
      }
      if (action === 'close-person') {
        emit({ type: 'select', id: null });
        requestAnimationFrame(() => refs.popChip.focus());
        return;
      }
      if (action === 'compare') {
        emit({ type: 'compare' });
        requestAnimationFrame(() => q('.fb2-compare-card [data-action="dismiss-comparison"]').focus());
        return;
      }
      if (action === 'dismiss-comparison') {
        emit({ type: 'dismissComparison' });
        (godOpen ? refs.compareBtn : refs.godTrigger).focus();
        return;
      }
      if (action === 'restore') {
        emit({ type: 'restore' });
        return;
      }
      if (action === 'finish') {
        emit({ type: 'finish' });
        return;
      }
      if (action === 'next-day') {
        emit({ type: 'nextDay' });
        return;
      }
      if (action === 'save') {
        emit({ type: 'save' });
        return;
      }
      if (action === 'load') {
        emit({ type: 'load' });
        return;
      }
      if (action === 'undo') {
        emit({ type: 'undo' });
        return;
      }
      if (action === 'legacy') {
        emit({ type: 'legacy' });
        return;
      }
      if (action === 'reset-arm') {
        setResetArmed(true);
        return;
      }
      if (action === 'reset-cancel') {
        setResetArmed(false);
        refs.resetArmBtn.focus();
        return;
      }
      if (action === 'reset-confirm') {
        setResetArmed(false);
        emit({ type: 'reset' });
        return;
      }
      if (['intervene-wage','intervene-price','intervene-tax','intervene-subsidy'].includes(action)) {
        const kind=action.slice('intervene-'.length);
        const field=refs[kind+'Input'];
        field.required=true;
        if(!field.reportValidity())return;
        const value=field.valueAsNumber;
        emit({type:'intervene',kind,value,...(kind==='wage'?{shop:refs.wageShop.value}:{})});
        return;
      }
      if (action === 'intervene-grant' && lastSelectedId) {
        const value = parseClampedInt(refs.grantInput.value, 1, 50, 10);
        refs.grantInput.value = String(value);
        emit({ type: 'intervene', kind: 'grant', id: lastSelectedId, value });
        return;
      }
      if (action === 'intervene-trust' && lastSelectedId) {
        const target = refs.trustTarget.value;
        if (!target) return;
        const value = parseClampedInt(refs.trustInput.value, -5, 5, 1);
        refs.trustInput.value = String(value);
        emit({ type: 'intervene', kind: 'trust', id: lastSelectedId, target, value });
        return;
      }
      if (action === 'choice-quit' && lastSelectedId) {
        const cmd = { type: 'intervene', kind: 'quit', id: lastSelectedId };
        if (lastSelectedJob) cmd.shop = lastSelectedJob;
        emit(cmd);
        return;
      }
      if (action === 'choice-start' && lastSelectedId) {
        const shop = refs.choiceShop.value || 'bakery';
        emit({ type: 'intervene', kind: 'start', id: lastSelectedId, shop });
        return;
      }
      if (action === 'choice-move' && lastSelectedId) {
        const cmd = { type: 'intervene', kind: 'move', id: lastSelectedId };
        if (refs.choiceShop.value) cmd.shop = refs.choiceShop.value;
        if (refs.choiceTarget.value) cmd.target = refs.choiceTarget.value;
        emit(cmd);
        return;
      }
      if (action === 'choice-bond' && lastSelectedId) {
        const target = refs.choiceTarget.value;
        if (!target) return;
        emit({ type: 'intervene', kind: 'bond', id: lastSelectedId, target });
        return;
      }
      return;
    }

    // Allow clicking directly on an event card with a causal chain to toggle its trace.
    const eventItem = el.closest('.fb2-event-item[data-has-trace="true"]');
    if (eventItem && root.contains(eventItem)) {
      const key = eventItem.getAttribute('data-event-key');
      const scope = eventItem.getAttribute('data-trace-scope');
      if (key) {
        const set = scope === 'ledger' ? expandedLedgerTraces : expandedResidentTraces;
        if (set.has(key)) set.delete(key);
        else set.add(key);
        render(latestFrame, latestUi);
      }
    }
  }

  function dismissOverlay() {
    if (directoryOpen) {
      setDirectory(false);
      refs.popChip.focus();
    } else if (resetArmed) {
      setResetArmed(false);
      refs.resetArmBtn.focus();
    } else if (latestUi.comparison?.length) {
      q('.fb2-compare-card [data-action="dismiss-comparison"]').click();
    } else if (godOpen) {
      setGodOpen(false);
      refs.godTrigger.focus();
    } else return false;
    return true;
  }

  function handleKeyDown(event) {
    if (destroyed || event.defaultPrevented || event.isComposing || doc.querySelector('dialog[open]')) return;
    if (event.key === 'Escape') {
      if (!dismissOverlay() && lastSelectedId) refs.closePersonBtn.click();
      return;
    }
    const tab = event.target.closest?.('[role="tab"]');
    if (!tab || !root.contains(tab)) return;
    const tabs = [...tab.parentElement.querySelectorAll('[role="tab"]')];
    const n = tabs.length;
    const index = tabs.indexOf(tab);
    const next = {ArrowLeft:(index+n-1)%n, ArrowRight:(index+1)%n, Home:0, End:n-1}[event.key];
    if (next !== undefined) {
      event.preventDefault();
      tabs[next].focus();
      tabs[next].click();
    }
  }

  function handlePointerDown(event) {
    if (destroyed) return;
    // Prevent drags starting on interactive HUD panels from bubbling to shared camera controls.
    if (event.target !== root) {
      event.stopPropagation();
    }
  }

  function handleWheel(event) {
    if (destroyed) return;
    if (event.target !== root) {
      event.stopPropagation();
    }
  }

  root.addEventListener('click', handleClick);
  root.addEventListener('change', handleChange);
  root.addEventListener('pointerdown', handlePointerDown);
  root.addEventListener('wheel', handleWheel, { passive: true });
  doc.addEventListener('keydown', handleKeyDown);

  /**
   * Reconcile an event list (resident or ledger) without resetting scroll position on unchanged frames.
   */
  function syncEventList(listEl, emptyEl, rowPool, expandedSet, rows, scope, residentChanged, lang) {
    const prevScrollHeight = listEl.scrollHeight;
    const prevScrollTop = listEl.scrollTop;
    const prevClientHeight = listEl.clientHeight;
    const wasNearBottom = prevScrollHeight - (prevScrollTop + prevClientHeight) <= 12;

    if (rows.length === 0) {
      for (const entry of rowPool.values()) {
        entry.li.remove();
      }
      rowPool.clear();
      setHidden(listEl, true);
      setHidden(emptyEl, false);
      return;
    }

    setHidden(listEl, false);
    setHidden(emptyEl, true);

    const activeKeys = new Set();
    for (let i = 0; i < rows.length; i += 1) {
      const row = rows[i];
      activeKeys.add(row.key);

      let entry = rowPool.get(row.key);
      if (!entry) {
        entry = createEventRow(doc, scope);
        rowPool.set(row.key, entry);
      }

      const hasTrace = Array.isArray(row.chain) && row.chain.length > 1;
      const isExpanded = hasTrace && expandedSet.has(row.key);

      setAttr(entry.li, 'data-event-key', row.key);
      setAttr(entry.li, 'data-has-trace', hasTrace ? 'true' : 'false');
      if (row.dayTag) {
        setText(entry.dayEl, row.dayTag);
        setHidden(entry.dayEl, false);
      } else {
        setHidden(entry.dayEl, true);
      }
      setText(entry.timeEl, row.time);
      setHidden(entry.timeEl, !row.time);
      setText(entry.textEl, row.text);

      if (row.amountText) {
        setText(entry.amountEl, row.amountText);
        setHidden(entry.amountEl, false);
      } else {
        setHidden(entry.amountEl, true);
      }

      if (row.policyText) {
        setText(entry.policyEl, row.policyText);
        setHidden(entry.policyEl, false);
      } else {
        setHidden(entry.policyEl, true);
      }

      const hasCause = Boolean(row.causeText);
      const hasDelta = Boolean(row.deltaText);
      setHidden(entry.meta, !hasCause && !hasDelta && !hasTrace);

      if (hasCause) {
        setText(entry.causeEl, row.causeText);
        setHidden(entry.causeEl, false);
      } else {
        setHidden(entry.causeEl, true);
      }

      if (hasDelta) {
        setText(entry.deltaEl, row.deltaText);
        setHidden(entry.deltaEl, false);
      } else {
        setHidden(entry.deltaEl, true);
      }

      if (hasTrace) {
        setText(entry.traceBtn, `${row.chain.length}${t(lang, 'traceStepsSuffix')} ${isExpanded ? '▴' : '▾'}`);
        setAttr(entry.traceBtn, 'aria-expanded', isExpanded ? 'true' : 'false');
        setHidden(entry.traceBtn, false);
      } else {
        setHidden(entry.traceBtn, true);
      }

      if (isExpanded) {
        setText(entry.traceTitle, t(lang, 'traceTitle'));
        renderCausalSteps(doc, entry.traceList, row.chain);
        setHidden(entry.traceBox, false);
      } else {
        setHidden(entry.traceBox, true);
      }

      const currentChild = listEl.children[i];
      if (currentChild !== entry.li) {
        listEl.insertBefore(entry.li, currentChild || null);
      }
    }

    for (const [key, entry] of rowPool.entries()) {
      if (!activeKeys.has(key)) {
        entry.li.remove();
        rowPool.delete(key);
      }
    }

    if (scope === 'resident') {
      const grew = rows.length > lastResidentRowCount;
      lastResidentRowCount = rows.length;
      if (residentChanged || (grew && wasNearBottom)) {
        listEl.scrollTop = listEl.scrollHeight;
      } else {
        listEl.scrollTop = prevScrollTop;
      }
    }
  }

  /**
   * Reconcile resident profile tab (memories, traits, directional trust).
   */
  function syncProfile(frame, person, lang) {
    const memories = getResidentMemories(person);
    const traits = getResidentTraits(person, lang);
    const relations = getResidentRelations(frame, person);
    const socialVal = Number.isFinite(person.social) ? Math.round(person.social) : null;

    const nextSig = buildProfileSignature(memories, traits, relations, socialVal, lang);
    if (nextSig === lastProfileSig) return;
    lastProfileSig = nextSig;

    // Memories
    refs.memoriesList.textContent = '';
    if (memories.length === 0) {
      setHidden(refs.memoriesList, true);
      setHidden(refs.memoriesEmpty, false);
    } else {
      setHidden(refs.memoriesList, false);
      setHidden(refs.memoriesEmpty, true);
      for (let i = 0; i < memories.length; i += 1) {
        const li = doc.createElement('li');
        li.className = 'fb2-memory-item';
        li.textContent = memories[i];
        refs.memoriesList.appendChild(li);
      }
    }

    // Traits (+ social fallback pill when traits omitted)
    const allTraits = traits.slice();
    if (socialVal !== null && !allTraits.some((tr) => tr.key === 'social' || tr.key === 'extraversion')) {
      allTraits.unshift({
        key: 'social',
        label: t(lang, 'socialLabel'),
        value: socialVal,
        pct: Math.round(clamp((socialVal / 5) * 100, 0, 100)),
      });
    }
    refs.traitsList.textContent = '';
    if (allTraits.length === 0) {
      setHidden(refs.traitsList, true);
      setHidden(refs.traitsEmpty, false);
    } else {
      setHidden(refs.traitsList, false);
      setHidden(refs.traitsEmpty, true);
      for (let i = 0; i < allTraits.length; i += 1) {
        const tr = allTraits[i];
        const box = doc.createElement('div');
        box.className = 'fb2-trait-item';

        const top = doc.createElement('div');
        top.className = 'fb2-trait-top';
        const nameSpan = doc.createElement('span');
        nameSpan.className = 'fb2-trait-name';
        nameSpan.textContent = tr.label;
        const valSpan = doc.createElement('span');
        valSpan.className = 'fb2-trait-val';
        valSpan.textContent = String(tr.value);
        top.append(nameSpan, valSpan);

        const bar = doc.createElement('div');
        bar.className = 'fb2-trait-bar';
        const fill = doc.createElement('div');
        fill.className = 'fb2-trait-fill';
        fill.style.width = `${tr.pct}%`;
        bar.appendChild(fill);

        box.append(top, bar);
        refs.traitsList.appendChild(box);
      }
    }

    // Trust relations
    refs.relationsList.textContent = '';
    if (relations.length === 0) {
      setHidden(refs.relationsList, true);
      setHidden(refs.relationsEmpty, false);
    } else {
      setHidden(refs.relationsList, false);
      setHidden(refs.relationsEmpty, true);
      for (let i = 0; i < relations.length; i += 1) {
        const rel = relations[i];
        const li = doc.createElement('li');
        li.className = 'fb2-rel-item';
        const nameSpan = doc.createElement('span');
        nameSpan.textContent = rel.name;
        const scoreSpan = doc.createElement('span');
        scoreSpan.className = 'fb2-rel-score';
        scoreSpan.setAttribute('data-tone', rel.tone);
        scoreSpan.textContent = rel.text;
        li.append(nameSpan, scoreSpan);
        refs.relationsList.appendChild(li);
      }
    }
  }

  /**
   * Reconcile town shops & treasury ledger view.
   */
  function syncLedger(frame, lang) {
    const summary = getLedgerSummary(frame, lang);
    const nextSig = buildLedgerSignature(summary, expandedLedgerTraces, lang);
    if (nextSig === lastLedgerSig) return;
    lastLedgerSig = nextSig;

    setText(refs.ledgerTreasury, summary.treasury !== null ? formatYuan(summary.treasury, lang) : '—');
    setText(refs.ledgerResidents, formatYuan(summary.residentsCash, lang));
    setText(refs.ledgerShopsTotal, formatYuan(summary.shopsCash, lang));

    // Policy pills
    refs.ledgerPolicies.textContent = '';
    const policyItems = [];
    if (summary.price !== null) policyItems.push(`${t(lang, 'priceLabel')} ${formatYuan(summary.price, lang)}`);
    if (summary.tax !== null) policyItems.push(`${t(lang, 'taxLabel')} ${summary.tax}%`);
    if (summary.subsidy !== null) {
      policyItems.push(`${t(lang, 'subsidyLabel')} ${formatYuan(summary.subsidy, lang)}${t(lang, 'perPersonUnit')}`);
    }
    if (policyItems.length > 0) {
      setHidden(refs.ledgerPolicies, false);
      for (let i = 0; i < policyItems.length; i += 1) {
        const span = doc.createElement('span');
        span.className = 'fb2-policy-chip';
        span.textContent = policyItems[i];
        refs.ledgerPolicies.appendChild(span);
      }
    } else {
      setHidden(refs.ledgerPolicies, true);
    }

    // Shops
    refs.ledgerShopsList.textContent = '';
    for (let i = 0; i < summary.shops.length; i += 1) {
      const shop = summary.shops[i];
      const card = doc.createElement('div');
      card.className = 'fb2-shop-card';
      card.setAttribute('data-shop-id', shop.id);

      const head = doc.createElement('div');
      head.className = 'fb2-shop-head';
      const nameEl = doc.createElement('span');
      nameEl.className = 'fb2-shop-name';
      nameEl.textContent = shop.name;
      const cashEl = doc.createElement('span');
      cashEl.className = 'fb2-shop-cash';
      cashEl.textContent = formatYuan(shop.cash, lang);
      head.append(nameEl, cashEl);

      const stats = doc.createElement('div');
      stats.className = 'fb2-shop-stats';
      const parts = [];
      if (shop.wage !== null) parts.push(`${t(lang, 'wageLabel')} ${formatYuan(shop.wage, lang)}`);
      if (shop.stock !== null) parts.push(`${t(lang, 'stockLabel')} ${shop.stock}`);
      if (shop.orders !== null) parts.push(`${t(lang, 'ordersLabel')} ${shop.orders}`);
      stats.textContent = parts.join(' · ') || '—';

      card.append(head, stats);
      refs.ledgerShopsList.appendChild(card);
    }

    // Recent monetary transfers with causal trace
    syncEventList(
      refs.ledgerTransfersList,
      refs.ledgerTransfersEmpty,
      ledgerRowPool,
      expandedLedgerTraces,
      summary.transfers,
      'ledger',
      false,
      lang,
    );
  }

  /**
   * Reconcile comparison card rows from ui.comparison (P0 capacity or P1-6 labeled intervention comparison).
   */
  function syncComparison(comparison, activeCapacity, lang) {
    const hasComparison = Array.isArray(comparison) && comparison.length > 0;
    setHidden(refs.compareCard, !hasComparison);
    setAttr(root, 'data-has-compare', hasComparison ? 'true' : 'false');

    const nextSig = buildComparisonSignature(comparison, activeCapacity, lang);
    if (nextSig === lastComparisonSig) return;
    lastComparisonSig = nextSig;

    if (!hasComparison) return;

    const containerEl = refs.compareRows;
    for (let i = 0; i < comparison.length; i += 1) {
      const item = comparison[i] || {};
      let rowRef = compareRowPool[i];
      if (!rowRef) {
        rowRef = createComparisonRow(doc);
        compareRowPool.push(rowRef);
        containerEl.appendChild(rowRef.article);
      }

      const hasExplicitLabel = typeof item.label === 'string' && item.label.trim().length > 0;
      const cap = normalizeCapacity(item.capacity);
      const isCurrent = typeof item.current === 'boolean'
        ? item.current
        : item.capacity !== undefined
          ? cap === activeCapacity
          : false;

      const tagText = hasExplicitLabel
        ? item.label.trim()
        : lang === 'en'
          ? (cap === 1 ? '1 job per shop' : '2 jobs per shop')
          : `每店 ${cap} 岗`;

      setAttr(rowRef.article, 'data-current', isCurrent ? 'true' : 'false');
      setText(rowRef.capTag, tagText);
      setText(rowRef.nameEl, typeof item.name === 'string' ? item.name : '');
      setText(rowRef.currentChip, t(lang, 'currentChip'));
      setHidden(rowRef.currentChip, !isCurrent);
      setText(rowRef.cashEl, `${t(lang, 'dayEndLabel')} ${formatYuan(item.cash, lang)}`);
      setText(rowRef.wagesEl, `${t(lang, 'wagesLabel')} ${formatYuan(item.wages, lang)}`);
      setText(rowRef.summaryEl, typeof item.summary === 'string' ? item.summary : '');
      setHidden(rowRef.article, false);
    }

    for (let i = comparison.length; i < compareRowPool.length; i += 1) {
      setHidden(compareRowPool[i].article, true);
    }
  }

  /**
   * Render latest read-only simulation frame and UI state.
   * Safe to invoke every animation frame without disrupting focus, inputs, scroll, or open drawer.
   * @param {object} frame
   * @param {object} ui
   */
  function render(frame = {}, ui = {}) {
    if (destroyed) return;

    const safeFrame = frame && typeof frame === 'object' ? frame : {};
    const safeUi = ui && typeof ui === 'object' ? ui : {};
    latestFrame = safeFrame;
    latestUi = safeUi;

    const lang = normalizeLang(safeUi.lang);
    currentLang = lang;
    applyStaticTranslations(lang);

    const people = Array.isArray(safeFrame.people) ? safeFrame.people : [];
    const capacity = normalizeCapacity(safeFrame.capacity);
    const speed = normalizeSpeed(safeUi.speed);
    const canRestore = Boolean(safeUi.canRestore);
    const canUndo = Boolean(safeUi.canUndo);
    const canLoad = Boolean(safeUi.canLoad);
    const follow = Boolean(safeUi.follow);
    const selectedId = typeof safeUi.selectedId === 'string' ? safeUi.selectedId : null;
    const noticeText = typeof safeUi.notice === 'string' ? safeUi.notice.trim() : '';
    const comparison = Array.isArray(safeUi.comparison) && safeUi.comparison.length > 0
      ? safeUi.comparison
      : null;

    lastFollow = follow;

    // 1. Top status bar
    setText(refs.day, formatDay(safeFrame.day, lang));
    const timeText = formatTime(safeFrame.time);
    setText(refs.time, timeText);
    setText(refs.period, getTimePeriodLabel(timeText, lang));
    setHidden(refs.ended, !safeFrame.ended);
    setHidden(refs.speedGroup, !!safeFrame.ended);
    setHidden(refs.topNextDayBtn, !safeFrame.ended);
    setText(refs.popCount, lang === 'en' ? `${people.length}` : `${people.length} 人`);

    for (let i = 0; i < speedButtons.length; i += 1) {
      const btn = speedButtons[i];
      const btnSpeed = Number.parseInt(btn.getAttribute('data-speed') || '1', 10);
      if (btnSpeed === 0) {
        setText(btn, t(lang, 'pause'));
      } else {
        setText(btn, btnSpeed + '×');
      }
      setAttr(btn, 'aria-pressed', btnSpeed === speed ? 'true' : 'false');
    }

    // 2. Notice toast
    if (noticeText) {
      setText(refs.noticeText, noticeText);
      setHidden(refs.notice, false);
    } else {
      setHidden(refs.notice, true);
    }

    // 3. Tool Drawer controls (open state & active tab stay untouched by render)
    for (let i = 0; i < capacityButtons.length; i += 1) {
      const btn = capacityButtons[i];
      const btnCap = Number.parseInt(btn.getAttribute('data-capacity') || '2', 10);
      setAttr(btn, 'aria-pressed', btnCap === capacity ? 'true' : 'false');
    }
    for (let i = 0; i < liveCapacityButtons.length; i += 1) {
      const btn = liveCapacityButtons[i];
      const btnCap = Number.parseInt(btn.getAttribute('data-live-capacity') || '2', 10);
      setAttr(btn, 'aria-pressed', btnCap === capacity ? 'true' : 'false');
    }

    setHidden(refs.godRestoreBtn, !canRestore || !!comparison);
    setHidden(refs.finishBtn, !!safeFrame.ended);
    setHidden(refs.nextDayBtn, !safeFrame.ended);
    setHidden(refs.undoBtn, !canUndo);
    setHidden(refs.interveneUndoBtn, !canUndo);
    setHidden(refs.loadBtn, !canLoad);
    setDisabled(refs.godRestoreBtn, !canRestore);
    setAttr(
      refs.godRestoreBtn,
      'title',
      canRestore ? t(lang, 'restoreTitleReady') : t(lang, 'restoreTitleDisabled'),
    );
    setHidden(refs.compareRestoreBtn, !canRestore);
    setDisabled(refs.finishBtn, Boolean(safeFrame.ended));
    setDisabled(refs.nextDayBtn, !safeFrame.ended);
    setDisabled(refs.undoBtn, !canUndo);
    setDisabled(refs.interveneUndoBtn, !canUndo);
    setDisabled(refs.loadBtn, !canLoad);

    // Compare button and title adapt when an intervention is active (ui.canUndo).
    setText(refs.compareBtn, canUndo ? t(lang, 'compareIntervention') : t(lang, 'compare'));
    setAttr(refs.compareBtn, 'title', canUndo ? t(lang, 'compareInterventionHint') : '');
    setText(refs.compareTitle, canUndo ? t(lang, 'compareInterventionTitle') : t(lang, 'compareTitle'));
    setAttr(refs.compareCard, 'aria-label', refs.compareTitle.textContent);
    setText(refs.compareHint, t(lang, 'compareInterventionHint'));
    setHidden(refs.compareHint, !canUndo);

    // Sync shop dropdowns & policy inputs without clobbering active user edits
    const rawShops = safeFrame.shops && typeof safeFrame.shops === 'object' ? safeFrame.shops : {};
    const shopOptions = SHOP_IDS.map((id) => ({
      value: id,
      label: formatShopName(id, lang, rawShops[id]?.name),
    }));
    lastShopOptsSig = syncSelectOptions(doc, refs.wageShop, shopOptions, lastShopOptsSig);
    lastChoiceShopOptsSig = syncSelectOptions(doc, refs.choiceShop, shopOptions, lastChoiceShopOptsSig);

    const activeWageShop = refs.wageShop.value || 'bakery';
    const shopWageVal = rawShops[activeWageShop] && Number.isFinite(rawShops[activeWageShop].wage)
      ? rawShops[activeWageShop].wage
      : null;
    if (shopWageVal !== null) {
      const wageKey = `${activeWageShop}:${shopWageVal}`;
      if (wageKey !== lastSyncedWageKey) {
        lastSyncedWageKey = wageKey;
        syncInputValue(refs.wageInput, shopWageVal);
      }
    }

    if (Number.isFinite(safeFrame.price) && safeFrame.price !== lastSyncedPrice) {
      lastSyncedPrice = safeFrame.price;
      syncInputValue(refs.priceInput, safeFrame.price);
    }
    if (Number.isFinite(safeFrame.tax) && safeFrame.tax !== lastSyncedTax) {
      lastSyncedTax = safeFrame.tax;
      syncInputValue(refs.taxInput, safeFrame.tax);
    }
    if (Number.isFinite(safeFrame.subsidy) && safeFrame.subsidy !== lastSyncedSubsidy) {
      lastSyncedSubsidy = safeFrame.subsidy;
      syncInputValue(refs.subsidyInput, safeFrame.subsidy);
    }

    // 4. Ledger view
    syncLedger(safeFrame, lang);

    // 5. Selected resident card
    const currentDayNum = Number.isFinite(safeFrame.day) ? Math.floor(safeFrame.day) : 1;
    if (lastDay !== null && currentDayNum !== lastDay) {
      expandedResidentTraces.clear();
    }
    lastDay = currentDayNum;

    const selectedPerson = findSelectedPerson(safeFrame, selectedId);
    const residentChanged = selectedId !== lastSelectedId;
    if(directoryOpen) updateResidents(people,selectedId,lang);
    if (residentChanged) {
      if (selectedId && directoryOpen) setDirectory(false);
      expandedResidentTraces.clear();
      lastResidentRowCount = 0;
      q('[data-ref=personPortrait]').innerHTML=selectedPerson?portrait(residentStyle?.(selectedId,selectedPerson.age)):'';
      foldPerson(false);
      setPersonTab('events');
    }
    lastSelectedId = selectedId;
    lastSelectedJob = selectedPerson && typeof selectedPerson.job === 'string' ? selectedPerson.job : null;

    if (selectedPerson) {
      setHidden(refs.personCard, false);
      if (residentChanged && doc.activeElement === q('[data-action="watch-ada"]')) refs.fold.focus();
      setText(
        refs.personName,
        typeof selectedPerson.name === 'string' ? selectedPerson.name : selectedPerson.id,
      );

      if (Number.isFinite(selectedPerson.age)) {
        const ageNum = Math.floor(selectedPerson.age);
        setText(refs.personAge, lang === 'en' ? `${ageNum} ${t(lang, 'ageUnit')}` : `${ageNum} 岁`);
        setHidden(refs.personAge, false);
      } else {
        setHidden(refs.personAge, true);
      }

      const placeText = typeof selectedPerson.place === 'string' && selectedPerson.place.trim()
        ? selectedPerson.place.trim()
        : t(lang, 'defaultPlace');
      setText(refs.personPlace, placeText);

      if (lastSelectedJob) {
        setText(refs.personJob, formatShopName(lastSelectedJob, lang, rawShops[lastSelectedJob]?.name));
        setHidden(refs.personJob, false);
      } else {
        setHidden(refs.personJob, true);
      }

      setText(refs.followBtn, follow ? t(lang, 'following') : t(lang, 'follow'));
      setAttr(refs.followBtn, 'aria-pressed', follow ? 'true' : 'false');

      setText(refs.personCash, formatYuan(selectedPerson.cash, lang));

      const energy = formatEnergy(selectedPerson.energy);
      setText(refs.personEnergy, energy.label);
      setAttr(refs.personEnergyFill, 'data-level', energy.level);
      const widthText = `${energy.value}%`;
      if (refs.personEnergyFill.style.width !== widthText) {
        refs.personEnergyFill.style.width = widthText;
      }

      setHidden(refs.personMoving, !selectedPerson.moving);
      setText(refs.personAction, typeof selectedPerson.action === 'string' ? selectedPerson.action : '—');
      setText(refs.personWhy, typeof selectedPerson.why === 'string' ? selectedPerson.why : '—');
      setText(refs.personGoal, typeof selectedPerson.goal === 'string' ? selectedPerson.goal : '—');

      // Social buttons highlight
      const curSocial = Number.isFinite(selectedPerson.social) ? Math.round(selectedPerson.social) : null;
      for (let i = 0; i < socialButtons.length; i += 1) {
        const sBtn = socialButtons[i];
        const sVal = Number.parseInt(sBtn.getAttribute('data-social-val') || '0', 10);
        setAttr(sBtn, 'aria-pressed', curSocial === sVal ? 'true' : 'false');
      }

      // Peer resident dropdowns (for trust & bond/move)
      const peerOptions = people
        .filter((p) => p && p.id && p.id !== selectedPerson.id)
        .map((p) => ({ value: p.id, label: typeof p.name === 'string' && p.name ? p.name : p.id }));
      const effectivePeerOptions = peerOptions.length > 0
        ? peerOptions
        : [{ value: '', label: t(lang, 'noOtherResidents') }];

      lastPeerOptsSig = syncSelectOptions(doc, refs.trustTarget, effectivePeerOptions, lastPeerOptsSig);
      lastChoicePeerOptsSig = syncSelectOptions(doc, refs.choiceTarget, effectivePeerOptions, lastChoicePeerOptsSig);
      setDisabled(refs.choiceBondBtn, peerOptions.length === 0);

      // Events tab (filtered P0+P1-6 feed, full-graph causal tracing)
      const residentEvents = getResidentEvents(safeFrame, selectedPerson.id, lang);
      const nextEventsSig = `${lang}#${buildEventsSignature(residentEvents, expandedResidentTraces)}`;
      if (residentChanged || nextEventsSig !== lastEventsSig) {
        lastEventsSig = nextEventsSig;
        syncEventList(
          refs.eventsList,
          refs.eventsEmpty,
          eventRowPool,
          expandedResidentTraces,
          residentEvents,
          'resident',
          residentChanged,
          lang,
        );
      }

      // Profile tab (memories, traits, trust)
      syncProfile(safeFrame, selectedPerson, lang);
    } else {
      setHidden(refs.personCard, true);
    }

    // 6. Comparison card
    syncComparison(comparison, capacity, lang);

    // 7. Click-resident hint (visible only when observing freely without selected person or comparison overlay)
    const showHint = !selectedPerson && !comparison && !godOpen && !directoryOpen;
    setHidden(refs.hint, !showHint);
  }

  /**
   * Unmount HUD DOM, detach listeners, and release injected styles.
   */
  function destroy() {
    if (destroyed) return;
    destroyed = true;
    assistant.clear();

    root.removeEventListener('click', handleClick);
    root.removeEventListener('change', handleChange);
    root.removeEventListener('pointerdown', handlePointerDown);
    root.removeEventListener('wheel', handleWheel);
    doc.removeEventListener('keydown', handleKeyDown);
    root.remove();
    eventRowPool.clear();
    ledgerRowPool.clear();
    compareRowPool.length = 0;
    expandedResidentTraces.clear();
    expandedLedgerTraces.clear();

    if (restoredContainerPosition !== null) {
      container.style.position = restoredContainerPosition;
      restoredContainerPosition = null;
    }

    releaseHudStyles(doc);
  }

  return { render, destroy, dismissOverlay };
}
