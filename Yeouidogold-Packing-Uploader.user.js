// ==UserScript==
// @name         Yeouidogold Packing Uploader
// @namespace    https://github.com/kiwonjin-hash/pickup
// @version      1.0.0
// @description  여의도금거래소 패킹 업로더
// @match        *://*/*get_order_print_popup.cm*
// @grant        GM_xmlhttpRequest
// @connect      script.google.com
// @connect      script.googleusercontent.com
// @downloadURL  https://raw.githubusercontent.com/kiwonjin-hash/pickup/main/yeouidogold-packing-uploader.user.js
// @updateURL    https://raw.githubusercontent.com/kiwonjin-hash/pickup/main/yeouidogold-packing-uploader.user.js
// ==/UserScript==

(function () {
    console.log("[PackingUploader] loaded", location.href);
  "use strict";
    console.log("[PackingUploader] injected", location.href, document.readyState);

  const WEBAPP_URL = "https://script.google.com/macros/s/AKfycby83pkIxxxKxdyyQK2r1OSwDaYw-Mx3FiCheWpoFz66_B2KOOWO3cDl2Z8GeAzNBKk/exec"; //
  const ORDER_NO_RE = /\b20\d{10,}\b/;
  const PHONE_RE = /(01[0-9]-\d{3,4}-\d{4})/;

  const txt = (el) => (el?.textContent || "").replace(/\s+/g, " ").trim();

  const NAME_RE = /주문자\s*정보[\s\S]*?\n\s*([가-힣A-Za-z]{2,20})\s*\n/;

function findNameAround(el) {

  const root = el.closest(".print-wrap") || document.body;


  const t = (root.innerText || "").replace(/\r/g, "");


  let m = t.match(/주문자\s*정보\s*\n\s*([^\n]{2,30})\s*\n\s*[^\n@]+@[^\n]+\n/);
  if (m) return m[1].trim();


  m = t.match(/\n\s*([^\n]{2,30})\s*\n\s*[^\n@]+@[^\n]+\n\s*01[0-9]-/);
  if (m) return m[1].trim();

  return "";
}

  function findOrderNoAround(el) {
    let node = el;
    for (let i = 0; i < 12; i++) {
      if (!node) break;
      const m = txt(node).match(ORDER_NO_RE);
      if (m) return m[0];
      node = node.parentElement;
    }
    const m2 = document.body.innerText.match(ORDER_NO_RE);
    return m2 ? m2[0] : "";
  }

  function findPhoneAround(el) {
    let node = el;
    for (let i = 0; i < 12; i++) {
      if (!node) break;
      const m = txt(node).match(PHONE_RE);
      if (m) return m[0];
      node = node.parentElement;
    }
    const m2 = document.body.innerText.match(PHONE_RE);
    return m2 ? m2[0] : "";
  }

  function isItemsTable(table) {
    const head = txt(table.querySelector("thead")) || txt(table.querySelector("tr"));
    return head.includes("옵션") && head.includes("수량") && (head.includes("단가") || head.includes("소계"));
  }

  function parseItemsFromTable(table) {
    const items = [];
    const trs = [...table.querySelectorAll("tbody tr")];

    for (const tr of trs) {
      const tds = [...tr.querySelectorAll("td")].map(td => txt(td)).filter(Boolean);
      if (!tds.length) continue;

      const qty = tds.find(v => /^\d{1,3}$/.test(v));
      if (!qty) continue;

   
      const candidates = tds
        .filter(v => v && !v.includes("원") && !/취소|완료|신청|합계|배송비/.test(v))
        .sort((a,b) => b.length - a.length);

      const name = candidates[0];
      if (!name) continue;

      items.push(`${name} x${qty}`);
    }

    return [...new Set(items)];
  }

  function buildRows() {
    const tables = [...document.querySelectorAll("table")].filter(isItemsTable);

    const rows = [];
    for (const table of tables) {
      const orderNo = findOrderNoAround(table);
      const phone = findPhoneAround(table);
      const itemsArr = parseItemsFromTable(table);

      if (!orderNo) continue;

        const name = findNameAround(table);

      rows.push({
        order_no: orderNo,
          name,
        phone,
        items: itemsArr.join("\n"),
      });
    }

 
    const seen = new Set();
    const dedup = [];
    for (const r of rows) {
      if (seen.has(r.order_no)) continue;
      seen.add(r.order_no);
      dedup.push(r);
    }
    return dedup;
  }

function downloadCSV(rows) {
  const header = ["order_no", "name", "phone", "items"];


  const esc = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;


  const excelText = (v) => {
    const s = String(v ?? "");
    return s ? `="${s.replace(/"/g, '""')}"` : "";
  };

  const csv = [
    header.join(","),
    ...rows.map((r) => {
      const row = header.map((k) => {
        if (k === "order_no") return esc(excelText(r[k])); // ✅ order_no만 특수 처리
        return esc(r[k]);
      });
      return row.join(",");
    }),
  ].join("\n");

  const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = `packing_list_${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(a);
  a.click();
  a.remove();
}

  function postToGoogle(rows) {
  const batchId = new Date().toISOString().slice(0,10);
  const payload = JSON.stringify({ batch_id: batchId, rows });

  return new Promise((resolve, reject) => {
    GM_xmlhttpRequest({
      method: "POST",
      url: WEBAPP_URL,
      data: payload,
      headers: { "Content-Type": "application/json" },
      followRedirects: true,
      onload: (res) => {
        // 200~299만 성공 처리
        if (res.status >= 200 && res.status < 300) {
          resolve(res.responseText);
          return;
        }
        reject(new Error(`HTTP ${res.status}: ${res.responseText}`));
      },
      onerror: (err) => reject(err),
      ontimeout: () => reject(new Error("Request timeout")),
      timeout: 20000,
    });
  });
}
  function mountButton() {
    const btn = document.createElement("button");
    btn.id = "yg-packing-uploader-btn";
    btn.textContent = "📦 포장리스트 업로드";
    btn.style.cssText = `
      position: fixed; top: 16px; right: 16px; z-index: 99999;
      padding: 10px 12px; border-radius: 10px; border: 1px solid #111;
      background: #111; color: #fff; font-size: 13px; cursor: pointer;
      box-shadow: 0 6px 18px rgba(0,0,0,.18);
    `;

    const small = document.createElement("div");
    small.textContent = "CSV도 같이 저장됨";
    small.style.cssText = `position: fixed; top: 52px; right: 18px; z-index: 99999; font-size: 11px; opacity: .7;`;

    btn.onclick = async () => {
      try {
        btn.disabled = true;
        btn.textContent = "⏳ 파싱/업로드 중...";

        const rows = buildRows();
        if (!rows.length) {
          alert("주문/아이템을 못 찾았음. (테이블 구조 확인 필요)");
          btn.disabled = false;
          btn.textContent = "📦 포장리스트 업로드";
          return;
        }

     
        downloadCSV(rows);

    
        await postToGoogle(rows);

        btn.textContent = "✅ 업로드 완료";
        setTimeout(() => {
          btn.disabled = false;
          btn.textContent = "📦 포장리스트 업로드";
        }, 1500);
      } catch (e) {
        console.error(e);
        alert("업로드 실패. 콘솔 로그 확인해줘.");
        btn.disabled = false;
        btn.textContent = "📦 포장리스트 업로드";
      }
    };

    document.body.appendChild(btn);
    document.body.appendChild(small);
  }

function safeMount() {
 
  if (document.getElementById("yg-packing-uploader-btn")) return;

  mountButton();
}


if (document.readyState === "complete" || document.readyState === "interactive") {
  safeMount();
} else {
  window.addEventListener("DOMContentLoaded", safeMount);
}


const mo = new MutationObserver(() => safeMount());
mo.observe(document.documentElement, { childList: true, subtree: true });
})();