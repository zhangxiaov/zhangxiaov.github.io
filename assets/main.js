/**
 * 站点公共脚本
 * - 单字搜索：依赖 search-cn.js 提供的 window.ZI_RAW（紧凑编码字符串）
 * - 只在存在 .zsearch-form 的页面（当前为 index_cn.html）初始化
 * 注意：JSON-LD 结构化数据继续内嵌在 HTML <head> 中，不要迁移到本文件。
 */
(function () {
  "use strict";

  var form = document.querySelector(".zsearch-form");
  if (!form) return;

  var input = form.querySelector(".zsearch-input");
  var results = document.querySelector(".zsearch-results");

  // 解码紧凑数据：[id增量base36][原字][_异体字?]，记录无分隔符
  // base36 仅 [0-9a-z]，汉字 >127，"_" 为异体标记；用 codePointAt 处理扩展区代理对
  var data = (function () {
    var s = window.ZI_RAW || "";
    var out = [], id = 0, acc = 0, cur = null, alt = false;
    for (var i = 0; i < s.length; ) {
      var code = s.charCodeAt(i);
      if ((code >= 48 && code <= 57) || (code >= 97 && code <= 122)) {
        acc = acc * 36 + parseInt(s.charAt(i), 36);
        i++;
      } else if (code === 95) {
        alt = true;
        i++;
      } else {
        var cp = s.codePointAt(i);
        var ch = String.fromCodePoint(cp);
        i += cp > 0xffff ? 2 : 1;
        if (alt && cur) {
          cur[2] = ch;
          alt = false;
        } else {
          id += acc;
          acc = 0;
          cur = [String(id), ch, ch];
          out.push(cur);
        }
      }
    }
    return out;
  })();

  var LIMIT = 30;

  function escapeHtml(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  function clear() {
    results.innerHTML = "";
    results.hidden = true;
  }

  function show(q) {
    q = q.trim();
    if (!q) return clear();

    var hits = [];
    var i, j, r;
    for (i = 0; i < data.length && hits.length < LIMIT; i++) {
      r = data[i];
      if (r[1] === q || r[2] === q) hits.push(r);
    }
    // 精确匹配不足时，再做包含匹配（异体双向）
    if (hits.length < LIMIT) {
      for (j = 0; j < data.length && hits.length < LIMIT; j++) {
        r = data[j];
        if (hits.indexOf(r) !== -1) continue;
        if (r[1].indexOf(q) !== -1 || r[2].indexOf(q) !== -1) hits.push(r);
      }
    }

    if (!hits.length) {
      results.innerHTML = '<div class="zsearch-empty">未找到「' + escapeHtml(q) + '」</div>';
      results.hidden = false;
      return;
    }

    var html = "";
    for (var k = 0; k < hits.length; k++) {
      var h = hits[k];
      var label = h[1] === h[2] ? h[1] : h[1] + " / " + h[2];
      html +=
        '<a class="zsearch-hit" href="cn/' +
        encodeURIComponent(h[0]) +
        '.html">' +
        '<span class="hz">' + escapeHtml(h[2] || h[1]) + "</span>" +
        '<span class="alt">' + escapeHtml(label) + "</span>" +
        '<span class="go">查字源 →</span>' +
        "</a>";
    }
    results.innerHTML = html;
    results.hidden = false;
  }

  input.addEventListener("input", function () {
    show(input.value);
  });

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    var first = results.querySelector(".zsearch-hit");
    if (first) window.location.href = first.href;
  });

  // 点击结果之外的地方收起
  document.addEventListener("click", function (e) {
    if (!form.contains(e.target) && !results.contains(e.target)) clear();
  });
})();
