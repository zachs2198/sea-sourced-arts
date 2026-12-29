/*
  Sea Sourced Arts: works out what a plain request means, such as
  "Make the Shell Bouquet $45 and mark the Golden Fish as sold."

  It changes nothing itself. It returns what it understood, and the edit page shows that
  to be checked before anything is saved. What it can't work out is handed back, never guessed.
*/
(function (root) {
  "use strict";

  const list = (words) => new Set(words.split(" "));

  // Everyday words that don't say which piece is meant or what to change.
  const FILLER = list("a an the and or of on in at to for as is are be been being was were am it its it's them they their this that these those there here " +
    "i i'd i'm i'll we we'd you your my our me us he she her his please thanks thank hi hello hey ok okay so just now then also too again still only really very " +
    "can could would should shall will need needs want wants wanna like let let's have has had get gets got do does did go goes going went come comes " +
    "make makes making change changes changed changing set sets update updates updated put puts putting say says mark marks marked show shows give gives " +
    "price prices priced pricing cost costs costing charge worth sell sells selling asking dollar dollars buck bucks usd inch inches size sizes sized measures measure " +
    "piece pieces one ones art artwork item items thing things picture pictures painting paintings listing listings website site shop store page online web list " +
    "with by from up down off out if but because since when actually instead than what which who how about around roughly approximately approx maybe " +
    "name names named title titled call called rename renamed description descriptions words text wording new old current currently each every all both everything " +
    "move moved place places back sign label sticker status price's sale sales percent s t don't dont not no yes well right exactly amount total " +
    "lower lowers lowered raise raises raised reduce reduced increase increased decrease decreased drop drops dropped cut bump knock discount cheaper more less higher extra another " +
    "take takes taken taking bring brings add adds added turn turned someone somebody anybody customer lady guy man woman yesterday today morning tonight finally already " +
    "tall wide long high across deep's big's");

  // Words with a job of their own. They never count as a misspelled piece name.
  const COMMANDS = list("hand sold bought purchased hide hides hidden unhide delete deletes deleted erase erased remove removes removed trash rid pull pulled unlist relist available " +
    "unavailable stay stays keep keeps leave leaves same first last top bottom end front beginning second third fourth fifth number spot position feature featured features " +
    "photo photos image images pic pics gone undo revert email venmo zelle paypal payment pay big giant large huge biggest larger largest small little tiny mini smaller smallest only never");

  const GLUE = list("a an the of on in my with");
  const BIG = list("big bigger biggest giant large larger largest huge");
  const SMALL = list("small smaller smallest little tiny mini");
  const known = (word) => FILLER.has(word) || COMMANDS.has(word);

  /* ---------- Numbers written as words ---------- */

  const ONES = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9 };
  const TEENS = {
    ten: 10, eleven: 11, twelve: 12, thirteen: 13, fourteen: 14, fifteen: 15, sixteen: 16, seventeen: 17, eighteen: 18, nineteen: 19
  };
  const TENS = { twenty: 20, thirty: 30, forty: 40, fourty: 40, fifty: 50, sixty: 60, seventy: 70, eighty: 80, ninety: 90 };
  const ANY = Object.keys(Object.assign({}, ONES, TEENS, TENS)).join("|");
  const SPELLED = new RegExp("\\b(?:(?:a|" + ANY + ") hundred(?:(?: and)?[ -](?:" + ANY + "))?(?:[ -](?:" + Object.keys(ONES).join("|") + "))?" +
    "|(?:" + ANY + ")(?:[ -](?:" + ANY + "))*)\\b", "gi");

  // "Forty nine" is 49, "one seventy five" is 175 and "a hundred and ten" is 110.
  function digits(words) {
    return words.replace(SPELLED, (found) => {
      const parts = found.toLowerCase().split(/[ -]+/).filter((part) => part !== "and");
      if (parts.length === 1 && parts[0] === "one") return found;
      let total = 0;
      let hundreds = false;
      for (const part of parts) {
        if (part === "a") total = 1;
        else if (part === "hundred") { total = (total || 1) * 100; hundreds = true; }
        else if (part in TENS || part in TEENS) {
          const value = TENS[part] || TEENS[part];
          if (total > 0 && total < 10 && !hundreds) total = total * 100 + value;
          else if (total % 100 === 0) total += value;
          else return found;
        } else {
          if (total % 10 !== 0 || (total % 100 === 10)) return found;
          total += ONES[part];
        }
      }
      return String(total);
    });
  }

  /* ---------- Splitting the request into parts ---------- */

  const PART = new RegExp([
    "(?<act>\\uE002\\d+\\uE003)",
    "(?<quote>\\uE000\\d+\\uE001)",
    "(?<other>\\d{1,2}/\\d{1,2}(?:/\\d{2,4})?\\b|\\d{1,2}(?::\\d{2})?\\s*(?:am|pm)\\b|\\d{1,2}:\\d{2}\\b)",
    "(?<ordinal>\\d+(?:st|nd|rd|th)\\b)",
    "(?<percent>\\d+(?:\\.\\d+)?\\s*(?:%|percent\\b))",
    "(?<size>\\d+(?:\\.\\d+)?\\s*(?:[\"”″]|-?inch(?:es)?\\b|in\\b\\.?)?\\s*(?:x|×|by)\\s*\\d+(?:\\.\\d+)?(?:\\s*(?:x|×|by)\\s*\\d+(?:\\.\\d+)?)?(?:\\s*(?:[\"”″]|inch(?:es)?\\b|in\\b\\.?(?!\\s+[a-z])))?" +
      "|\\d+(?:\\.\\d+)?\\s*-?\\s*(?:[\"”″]|inch(?:es)?\\b|in\\b\\.?(?=\\s*(?:$|[,;.]|tall|wide|long|high|across))|feet\\b|foot\\b|ft\\b\\.?|cm\\b))",
    "(?<money>\\$\\s?\\d[\\d,]*(?:\\.\\d{1,2})?|\\d[\\d,]*(?:\\.\\d{1,2})?(?:\\s*(?:dollars?\\b|bucks?\\b|usd\\b)|\\$(?!\\s?\\d)))",
    "(?<number>#?\\d[\\d,]*(?:\\.\\d+)?)",
    "(?<word>[a-zà-ÿ]+(?:'[a-z]+)?)",
    "(?<stop>[,&+/])"
  ].join("|"), "gi");

  function partsOf(sentence) {
    return Array.from(sentence.matchAll(PART), (match) => {
      const kind = Object.keys(match.groups).find((name) => match.groups[name] !== undefined);
      const low = match[0].toLowerCase();
      const part = { kind: kind, raw: match[0], low: low, at: match.index, end: match.index + match[0].length };
      if (kind === "word" && /^(and|then|but|also|plus)$/.test(low)) part.kind = "stop";
      if (kind === "act" || kind === "quote") part.index = Number(low.slice(1, -1));
      if (/^(money|number|percent|ordinal)$/.test(kind)) part.value = Number(low.replace(/[^\d.]/g, "").replace(/\.$/, ""));
      return part;
    });
  }

  /* ---------- Which piece is meant ---------- */

  function noAccents(word) { return word.normalize("NFKD").replace(/[\u0300-\u036f]/g, ""); }

  function stem(word) {
    return word.replace(/'s$|'$/, "").replace(/ies$/, "y").replace(/(ss|sh|ch|x)es$/, "$1").replace(/([^s])s$/, "$1");
  }

  // How many letters have to change, with two swapped letters counting as one.
  function apart(a, b) {
    const rows = [Array.from({ length: b.length + 1 }, (_, n) => n)];
    for (let i = 1; i <= a.length; i += 1) {
      rows[i] = [i];
      for (let j = 1; j <= b.length; j += 1) {
        rows[i][j] = Math.min(rows[i - 1][j] + 1, rows[i][j - 1] + 1, rows[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
        if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) rows[i][j] = Math.min(rows[i][j], rows[i - 2][j - 2] + 1);
      }
    }
    return rows[a.length][b.length];
  }

  // 1 for the same word, less for one that's only close, and 0 for a different one.
  function alike(first, second) {
    const said = noAccents(first);
    const word = noAccents(second);
    if (said === word) return 1;
    const a = stem(said);
    const b = stem(word);
    if (a === b) return 0.95;
    if (known(said)) return 0;
    if (a.length >= 4 && b.startsWith(a)) return 0.6;
    if (b.length >= 4 && a.startsWith(b)) return 0.4;
    const off = Math.abs(a.length - b.length) > 2 ? 9 : apart(a, b);
    if (off === 1 && (Math.min(a.length, b.length) >= 5 || (a.length >= 4 && a.length !== b.length) || (a.length === 4 && Array.from(a).sort().join("") === Array.from(b).sort().join("")))) return 0.8;
    return off === 2 && Math.min(a.length, b.length) >= 7 ? 0.75 : 0;
  }

  function titleWords(piece) {
    return digits(piece.title.toLowerCase().replace(/[’']/g, "'").replace(/-/g, " ")).split(/[^a-zà-ÿ0-9']+/).filter(Boolean);
  }

  function inches(piece) {
    const found = String(piece.dimensions || "").match(/\d+(\.\d+)?/g);
    return found ? Math.max.apply(null, found.map(Number)) : 0;
  }

  // Finds each place the request names a piece. ids has more than one when it could be several.
  function findNames(parts, pieces) {
    const names = pieces.map((piece) => {
      const all = titleWords(piece);
      const main = all.filter((word) => !GLUE.has(word) && word !== "and");
      return { id: piece.id, all: all, main: main.length ? main : all, piece: piece };
    });
    const found = [];
    const word = (n) => (parts[n] && (parts[n].kind === "word" || parts[n].kind === "number") ? parts[n].low : "");

    for (let start = 0; start < parts.length; start += 1) {
      if (!word(start)) continue;
      let best = [];
      names.forEach((name) => {
        const left = name.main.slice();
        const hits = [];
        let sure = 0;
        let end = start;
        for (let n = start; n < parts.length; n += 1) {
          const said = word(n) || (name.all.includes("and") && parts[n].low === "and" ? "and" : "");
          if (!said) break;
          let pick = -1;
          let how = 0;
          left.forEach((one, index) => { const value = alike(said, one); if (value > how) { how = value; pick = index; } });
          let used = 1;
          let joinedUp = false;
          if (how < 0.8 && word(n + 1)) {
            // "Hand bag" is the same as "handbag".
            const joined = left.findIndex((one) => stem(said + word(n + 1)) === stem(one));
            if (joined >= 0) { pick = joined; how = 1; used = 2; joinedUp = true; }
          }
          if (pick >= 0 && how > 0) {
            for (let one = 0; one < used; one += 1) { hits.push({ word: left[pick], how: how, plain: joinedUp || !known(said) }); sure += how; }
            left.splice(pick, 1);
            n += used - 1;
            end = n + 1;
          } else if (n > start && (GLUE.has(said) || (said === "and" && name.all.includes("and")))) {
            continue;
          } else break;
        }
        if (!hits.length || !hits.some((hit) => hit.plain)) return;
        best.push({ id: name.id, hits: hits.length, sure: sure, whole: !left.length, end: end, head: hits.some((hit) => hit.word === name.main[name.main.length - 1]) });
      });
      if (!best.length) continue;

      const most = Math.max.apply(null, best.map((one) => one.hits));
      best = best.filter((one) => one.hits === most);
      const surest = Math.max.apply(null, best.map((one) => one.sure));
      if (surest <= most * 0.6) continue;
      best = best.filter((one) => one.sure >= surest * 0.55);
      if (best.some((one) => one.whole && one.sure >= most * 0.9)) best = best.filter((one) => one.whole);
      const end = Math.max.apply(null, best.map((one) => one.end));
      // A describing word on its own, such as "painted canvas", isn't the Painted Lobster.
      const next = word(end);
      const head = best.some((one) => one.head);
      const alone = !head && end - start === 1 && !/^(the|my|that|this|our)$/.test(word(start - 1)) && !/^ones?$/.test(next);
      if (!head && !names.some((name) => name.main.some((one) => alike(next, one) > 0)) && (alone || (next && !known(next)))) { start = end - 1; continue; }
      found.push({ from: start, to: end, ids: best.map((one) => one.id), head: head });
      start = end - 1;
    }

    // In "the painted fish", both words describe one piece.
    for (let n = found.length - 2; n >= 0; n -= 1) {
      if (!found[n].head && found[n].to === found[n + 1].from) { found[n + 1].from = found[n].from; found.splice(n, 1); }
    }

    found.forEach((name) => {
      const before = [parts[name.from - 1], parts[name.from - 2], parts[name.from - 3]].filter((part) => part && part.kind === "word").map((part) => part.low);
      const counted = parts[name.from - 1] && parts[name.from - 1].kind === "number" && parts[name.from - 1].value === name.ids.length;
      if (name.ids.length > 1 && (counted || before.some((said) => /^(all|both|every|each)$/.test(said)))) { name.many = true; return; }
      if (name.ids.length > 1) {
        const big = BIG.has(before[0]);
        if (big || SMALL.has(before[0])) {
          const sizes = name.ids.map((id) => inches(pieces.find((piece) => piece.id === id)));
          const most = big ? Math.max.apply(null, sizes) : Math.min.apply(null, sizes);
          if (sizes.every(Boolean) && sizes.filter((size) => size === most).length === 1) name.ids = [name.ids[sizes.indexOf(most)]];
        }
      }
      // "Midnight fish" is shown back whole, not just as "fish".
      let first = name.from;
      while (first > 0 && parts[first - 1].kind === "word" && (!known(parts[first - 1].low) || BIG.has(parts[first - 1].low) || SMALL.has(parts[first - 1].low))) first -= 1;
      name.shown = first;
    });
    return found;
  }

  /* ---------- Words to add, replace or use as a name ---------- */

  const UNFIT = /^(be|sound|something|look|read)\b|^(?:\w+ ){0,3}(shorter|longer|nicer|better|funnier|fancier|simpler|different)\b/i;

  function sentenceCase(words) {
    const text = words.trim();
    return text.charAt(0).toUpperCase() + text.slice(1);
  }

  function ended(words) { return /[.!?…"”)]$/.test(words) ? words : words + "."; }

  function nameCase(words) {
    const text = words.trim().replace(/[.!]+$/, "");
    if (/[A-Z]/.test(text)) return text;
    return text.replace(/[a-zà-ÿ]+(?:'[a-z]+)?/g, (word, at) => (at && GLUE.has(word)) || (at && /^(and|to|by|at|for|or)$/.test(word)) ? word : word.charAt(0).toUpperCase() + word.slice(1));
  }

  // Takes out the free text first, so the words in it aren't read as instructions.
  function takeText(sentence, quotes, acts, pieces) {
    const mark = (act) => { acts.push(act); return " \uE002" + (acts.length - 1) + "\uE003 "; };
    const plain = (words) => words.replace(/\uE000(\d+)\uE001/g, (all, n) => quotes[n]).trim();
    const only = (words) => /^\s*\uE000\d+\uE001\s*[.!]*\s*$/.test(words);
    // Ends a name or a few words where the next instruction starts.
    const split = (words) => {
      const at = words.search(/\s*(?:,|\band\b|\bthen\b)\s+(?:then\s+|also\s+)?(?:make|mark|set|change|hide|delete|remove|move|put|lower|raise|drop|the price|price|sell|add|it'?s? (?:sold|\$)|sold\b|\$)/i);
      return at > 0 ? [words.slice(0, at), words.slice(at)] : [words, ""];
    };
    let text = sentence;

    // Renaming: "rename the Golden Fish to Sunny", "the Golden Fish should be called Sunny".
    text = text.replace(/^(.*?)\b(rename|retitle)\s+(.+?)\s+(?:to|as)\s+(.+)$/i, (all, before, verb, piece, rest) => {
      const [name, after] = split(rest);
      return before + verb + " " + piece + mark({ kind: "title", text: nameCase(plain(name)) }) + after;
    });
    text = text.replace(/^(.*?\bchange\s+.*?\b(?:name|title)\b.*?)\s+to\s+(.+)$/i, (all, before, rest) => {
      if (/\b(description|price|size)\b/i.test(before)) return all;
      const [name, after] = split(rest);
      return before + mark({ kind: "title", text: nameCase(plain(name)) }) + after;
    });
    text = text.replace(/^(.+?)\s+(?:should be|is now|to be)\s+(?:called|named|titled)\s+(.+)$/i, (all, before, rest) => {
      const [name, after] = split(rest);
      return before + mark({ kind: "title", text: nameCase(plain(name)) }) + after;
    });

    text = text.replace(/^(.*?\b(?:call|name)\s+)(.+)$/i, (all, before, rest) => {
      const parts = partsOf(rest.replace(/-/g, " "));
      const name = findNames(parts, pieces)[0];
      if (!name || name.from > 1 || name.to >= parts.length || parts[name.to].kind === "stop") return all;
      const [called, after] = split(rest.slice(parts[name.to].at));
      return before + rest.slice(0, parts[name.to].at) + mark({ kind: "title", text: nameCase(plain(called)) }) + after;
    });

    // New words for a description: "change the description of the mermaid to ...".
    text = text.replace(/^(.*?\b(?:description|wording)\b.*?)(\s+(?:to say|to read|should say|should read|says|say|to|should be)\s*:?\s+|\s*:\s*)(.+)$/i, (all, before, link, rest) => {
      if (/should be\s*$/i.test(link) && !only(rest)) return all;
      if (!only(rest) && UNFIT.test(rest.trim())) return all;
      if (/\bto\b\s*$/i.test(before)) return all;
      const add = /\badd\b/i.test(before);
      return before + mark({ kind: "description", add: add, text: ended(sentenceCase(plain(rest).replace(/^that\s+/i, ""))) });
    });

    text = text.replace(/\b(?:add|put|leave|write|include)\s+(?:a\s+)?(?:note|line|sentence)\s+(?:to|on|in|for|under)\s+(.+?)(?:\s*:|\s+(?:that says|that|saying|to say))\s+(.+)$/i, (all, target, rest) =>
      target + mark({ kind: "description", add: true, text: ended(sentenceCase(plain(rest))) }));
    text = text.replace(/\badd\s+to\s+(.+?)(?:\s*:|\s+that)\s+(.+)$/i, (all, target, rest) => target + mark({ kind: "description", add: true, text: ended(sentenceCase(plain(rest))) }));
    text = text.replace(/\b(?:put|write|include)\s+(?:that\s+)?(.+?)\s+(?:in|into|on|at the end of)\s+((?:the\s+)?(?:\S+\s+){0,5}?(?:description|wording)\b.*)$/i, (all, words, target) =>
      mark({ kind: "description", add: true, text: ended(sentenceCase(plain(words))) }) + target);

    // "Add hand painted canvas to the mermaid", with or without "the description of".
    text = text.replace(/\badd(?:\s+(?:the words?|that))?\s+(.+?)\s+to\s+(the\s+end\s+of\s+)?(.+)$/i, (all, words, end, target) => {
      const said = plain(words);
      if (/^\$?\s?\d[\d,.]*\s*(%|percent|dollars?|bucks)?$/i.test(said) || /^(it|this|that|them)$/i.test(said)) return all;
      if (/^[\d.\s"”″]+(x|by|×|in|inch|inches|feet|ft|cm)\b[\d.\s"”″a-z]*$/i.test(said)) return words + " " + target;
      if (/\b(photos?|pictures?|pics?|images?|piece|item|listing)\b/i.test(said) && !only(words)) return all;
      if (/^(a\s+)?sold(\s+(sign|sticker|tag|label|banner))?$/i.test(said)) return "sold " + target;
      return mark({ kind: "description", add: true, text: ended(sentenceCase(said)) }) + (end || "") + target;
    });
    text = text.replace(/(^|[,:]\s*|\s)(?:and\s+|then\s+)?(?:also\s+)?(add|say|mention|include|write)(\s+that)?\s*:?\s+(.+)$/i, (all, before, verb, that, rest) => {
      const said = plain(rest);
      if (/\uE002/.test(rest) || /^to\s/i.test(said) || /^\$?\s?\d/.test(said) || /\b(photos?|pictures?|pics?|images?|new|another|piece|item|listing)\b/i.test(said) && !only(rest)) return all;
      if (UNFIT.test(said) || said.split(/\s+/).length < 2 && !only(rest)) return all;
      return before + ", " + mark({ kind: "description", add: true, text: ended(sentenceCase(said)) });
    });
    return text;
  }

  /* ---------- What to change ---------- */

  const PLACES = { first: 1, second: 2, third: 3, fourth: 4, fifth: 5, top: 1, front: 1, beginning: 1, last: 0, bottom: 0, end: 0 };

  // Reads one part of the request, without the piece's name. Returns null values for what it doesn't say.
  function readActions(parts, acts, count) {
    const mark = { act: "§a", quote: "§q", percent: "§p", size: "§s", money: "§m", number: "§n", ordinal: "§o", other: "§x", stop: "," };
    const words = " " + parts.map((part) => mark[part.kind] || part.low).join(" ") + " ";
    const has = (pattern) => pattern.test(words);
    const out = { any: false };
    const put = (name, value) => { out[name] = value; out.any = true; };
    const not = has(/ (don't|dont|do not|never|shouldn't) /);
    if (not) {
      if (has(/ (change|touch|move|edit) /)) put("keep", true); else out.unclear = true;
      return out;
    }

    parts.filter((part) => part.kind === "act").forEach((part) => {
      const act = acts[part.index];
      if (act.kind === "title") put("title", act.text);
      else put("description", { add: act.add, text: act.text });
    });

    const amount = has(/ §[mp] /);
    if (has(/ (big (photo|picture|image)|feature[ds]?|slideshow|banner|home ?page|top photo) /)) {
      put("featured", !has(/ (out|off|remove[ds]?|stop|longer|not|take|un) /));
      out.top = true;
    } else {
      const spot = parts.findIndex((part, n) => part.kind === "number" && (/^#/.test(part.low) || (parts[n - 1] && /^(number|spot|position)$/.test(parts[n - 1].low))));
      if (spot >= 0) { put("position", Math.min(Math.max(1, parts[spot].value), count)); parts = parts.filter((part, n) => n !== spot); }
      else if (has(/ (move|put|place|show|list|goes?) /)) {
        const place = parts.find((part) => part.low in PLACES || part.kind === "ordinal");
        if (place && !amount) put("position", place.kind === "ordinal" ? Math.min(Math.max(1, place.value), count) : PLACES[place.low] || count);
      }
    }

    if (has(/ (delete[ds]?|erased?|trash|rid of) /)) put("delete", true);
    else if (has(/ (not sold|isn't sold|unsold|didn't sell|hasn't sold|never sold|unhide|relist|bring back|back on|back up|put back|for sale|on sale|available) /) &&
      !has(/ (not|isn't|no longer) (for sale|available) /) && !(amount && !has(/ for sale /))) put("status", "for sale");
    else if (has(/ back /) && has(/ (put|bring|show|add) /) && !amount) put("status", "for sale");
    else if (has(/ (sold|bought|purchased) /)) put("status", "sold");
    else if (has(/ (hide|hides|hidden|unlist|removed?|removes|unavailable|not for sale|isn't for sale|not available|isn't available|no longer (for sale|available)) /) && !out.top) put("status", "hidden");
    else if (has(/ (take|takes|taken|pull|bring|come|comes) /) && has(/ (off|down|out) /) && !amount && !out.top) put("status", "hidden");

    const size = parts.find((part) => part.kind === "size");
    const bareSize = !size && has(/ (size|measures?) /) && parts.find((part) => part.kind === "number");
    if (size || bareSize) {
      const n = parts.indexOf(size || bareSize);
      const near = (parts[n + 1] || {}).low || "";
      const way = /^(tall|wide|long|high|across|deep)$/.test(near) ? " " + near.replace("high", "tall") : "";
      const numbers = (size || bareSize).low.match(/\d+(\.\d+)?/g);
      const unit = /feet|foot|ft/.test((size || {}).low) ? (numbers.join() === "1" ? " foot" : " feet") : /cm/.test((size || {}).low) ? " cm" : numbers.join() === "1" ? " inch" : " inches";
      const rough = /^(about|around|roughly|approximately|approx|maybe)$/.test((parts[n - 1] || {}).low || "");
      put("size", (rough ? "About " : "") + numbers.join(" x ") + unit + way);
    }

    // The amount after "from", "was" or "instead of" is the old price.
    const link = /^(to|at|for|be|is|are|now|only|just|price|priced|cost|costs|it|them|both|all|charge|asking|worth|about|by|be|make)$/;
    const values = parts.map((part, n) => ({ part: part, n: n })).filter((one) => /^(money|percent|number)$/.test(one.part.kind) && one.part !== bareSize)
      .filter((one) => !one.part.counts)
      .filter((one) => one.part.kind !== "number" || one.part.close || one.n === 0 || link.test((parts[one.n - 1] || {}).low || ""))
      .filter((one) => {
        const before = (parts[one.n - 1] || {}).low || "";
        return !/^(from|was|were|than|not)$/.test(before) && !(before === "of" && (parts[one.n - 2] || {}).low === "instead");
      });
    if (values.length) {
      const near = (one, step) => (parts[one.n + step] || {}).low || "";
      const exact = values.find((one) => one.part.kind !== "percent" && /^(to|at|for|be|is|now|only|just|price|priced|cost|costs|are)$/.test(near(one, -1)) && !/^(off|less|more|cheaper|higher|extra)$/.test(near(one, 1)));
      const one = exact || values[values.length - 1];
      const less = has(/ (off|less|lower(ed|s)?|drop(s|ped)?|reduced?|decreased?|cut|down|cheaper|discount|sale|knock|minus|subtract) /);
      const more = has(/ (raised?|raises|increased?|more|add|higher|extra|bump|another|up) /);
      const step = !exact && (one.part.kind === "percent" || /^(off|less|more|cheaper|higher|extra)$/.test(near(one, 1)) || /^(by|another)$/.test(near(one, -1)) ||
        (has(/ (add|knock|take|subtract|raise|increase|reduce|lower|drop|bump) /) && one.part.kind === "money" && !has(/ (make|set|price|should) /)));
      if (step) {
        if (less !== more) put("shift", { by: one.part.value * (less ? -1 : 1), percent: one.part.kind === "percent" });
        else out.unclear = true;
      } else if (has(/ (sold|bought|purchased)(?: [a-z'§]+){0,5} for §[mn] /)) {
        // What someone paid isn't a new price.
      } else if (one.part.value <= 0) out.unclear = true;
      else if (one.part.kind === "money" || !size) put("price", one.part.value);
    }

    if (!out.any && has(/ (stays?|keeps?|leaves?|same|unchanged|fine|good) /)) put("keep", true);
    return out;
  }

  /* ---------- A new piece ---------- */

  const NEW = /(?:^|[^a-z])(?:(?:a|an|another|one more|some|brand) )?new (?:piece|item|listing|painting|one)\b|\b(?:add|post|upload|list) (?:a|an|another|one more|my new|this new) (?!sold\b|note\b|line\b)[^.]*\b(?:piece|item|art|artwork|painting|listing|called|named)\b/i;

  // A new piece gets its own window. This takes its part out, and the rest is read as usual.
  function takeNew(lines, quotes, pieces) {
    const at = lines.findIndex((line) => NEW.test(line.text) && !/\b(?:the|that) new (?:piece|item|listing|painting|one)\b/i.test(line.text));
    if (at < 0) return null;
    const plain = (words) => words.replace(/\uE000(\d+)\uE001/g, (all, n) => quotes[n]).trim();
    const read = (words) => partsOf(digits(words).replace(/-/g, " "));
    const known = (words) => findNames(read(words), pieces).some((name) => name.head);

    // It can share a sentence with other requests, such as "make the star $80 and add a new piece".
    const text = lines[at].text;
    const found = text.match(NEW);
    const lead = text.slice(0, found.index + 1).match(/^(.*)\b(?:add|post|upload|list|put|make|create|start|have|got|made|finished|need|want|here's|there's)\b/i);
    const start = lead && !/^[a-z]/i.test(found[0]) ? lead[1].length : found.index;
    let rest = text.slice(start);

    const title = rest.match(/\b(?:called|named|titled|new \w+\s*:|new \w+ (?:for|of)(?: an?| the| my)?(?! ?[$\d]))\s+(\uE000\d+\uE001|.+?)(?=\s*(?:[,.!\n]|\$|\b(?:for|at|is|it's|it is|priced?|costs?|size|measures?)\b|\b\d+(?:\.\d+)?\s*(?:x|by|inch|in\b|"|dollars?|bucks?)|\band (?:it|its|it's|the price|price|make|mark|set|change|hide|delete|remove|move|put|lower|raise|rename)\b|$))/i);
    let name = title ? title[1] : "";
    let from = title ? title.index + title[0].length : found.index + found[0].length - start;
    const shared = name.match(/^(.+?)\s+and\s+(.+)$/i);
    if (shared && known(shared[2]) && /\$|\d|\bsold\b/.test(rest.slice(from))) { name = shared[1]; from = title.index + rest.slice(title.index).indexOf(name) + name.length; }

    let end = rest.length;
    for (const cut of rest.slice(from).matchAll(/(?:,|\band\b|\bthen\b|\balso\b)\s+/gi)) {
      const next = rest.slice(from + cut.index + cut[0].length).split(/,|\band\b|\bthen\b/i)[0];
      if (known(next)) { end = from + cut.index; break; }
    }
    lines[at].text = text.slice(0, start) + " " + rest.slice(end);
    rest = rest.slice(from, end);

    // "It's 8 by 10 and costs $60" and other sentences right after it are about it, too.
    const about = [];
    while (lines[at + 1] && !known(lines[at + 1].text) && !/\b(?:everything|every|all|undo)\b/i.test(lines[at + 1].text)) {
      const more = lines.splice(at + 1, 1)[0].text;
      const words = plain(more).replace(/^(?:the )?description(?: is| should (?:be|say))?\s*:?\s+/i, "");
      if (words.split(/\s+/).length > 3 && !/\d|\$/.test(words) && !/^(?:please|thank|can|could|put|move)\b/i.test(words)) about.push(ended(sentenceCase(words)));
      else rest += " , " + more;
    }
    const got = readActions(read(rest).filter((part) => part.kind !== "quote"), [], pieces.length);
    return {
      to: "add", title: nameCase(plain(name)), size: got.size || "", description: about.join(" "),
      price: got.price ? "$" + (Number.isInteger(got.price) ? got.price : got.price.toFixed(2)) : ""
    };
  }

  /* ---------- Print options and other headings ---------- */

  const ASKING = "(?:(?:please|can you|could you|can we|can i|i want to|i'd like to|i would like to|i need to|let's|also|and|then|hi|hey|ok|okay)[\\s,]+)*" +
    "(?:add|put|include|show|list|offer|make|create|have|say|write|sell|start)\\s+(?:in\\s+)?";

  // Sizes and prices for prints aren't the piece's own, so they go under a heading of their own on the website.
  function takeSection(raw, pieces) {
    const topic = /\bprints?\b|\b(?:add|make|create|put|start|write|need|want)\b[^.\n]*\b(?:section|heading|announcement)\b/i;
    const found = raw.match(topic);
    if (!found || pieces.some((piece) => /\bprints?\b/i.test(piece.title))) return null;

    // It starts at its own sentence, or after "and add" in a longer one.
    let start = 0;
    for (const stop of raw.slice(0, found.index).matchAll(/[.!?;]\s+|\n+/g)) start = stop.index + stop[0].length;
    const joined = raw.slice(start, found.index + 1).match(/^(.*[\w$])(?:,|\s+and|\s+then)\s+(?:also\s+)?(?:add|put|include|offer|list|create|start|sell|show)\b/i);
    if (joined) start += joined[1].length;

    // It runs to the end, unless a later sentence plainly changes a piece.
    let end = raw.length;
    for (const stop of raw.slice(start).matchAll(/[.!?;]\s+|\n+/g)) {
      const at = start + stop.index + stop[0].length;
      const next = raw.slice(at).split(/[.!?;]\s+|\n/)[0];
      if (/^(?:(?:and|then|also|please)\s+)*(?:make|mark|set|change|hide|delete|remove|rename|lower|raise|move)\b/i.test(next) && !/\bprints?\b/i.test(next)
        && findNames(partsOf(digits(next).replace(/-/g, " ")), pieces).some((name) => name.head)) { end = at; break; }
    }

    // What ChatGPT says about its own answer isn't for the website.
    let text = (raw.slice(start, end).match(/[^.!?\n]+(?:[.!?](?!\s|$)[^.!?\n]*)*[.!?]*|\n/g) || []).filter((part) => !/\bjson\b|\bedit page\b/i.test(part)).join("").replace(/^(?:,|\s|\band\b|\bthen\b)+/i, "").trim();
    let title = "";
    const named = text.match(new RegExp("^(?:" + ASKING + ")?[^\\n:]*?\\b(?:section|heading|announcement)\\b\\s*(?:called|named|titled|for|about|on)?\\s*:?\\s*\"?([^\\n\":,.]{2,60}?)\"?\\s*(?:$|\\n|[:,.]|\\b(?:that says|saying|that reads|with)\\b)", "i"));
    const first = text.split("\n")[0].replace(new RegExp("^" + ASKING, "i"), "").replace(/:\s*$/, "").trim();
    if (named) {
      title = named[1];
      text = text.slice(named[0].length);
    } else if (text.includes("\n") && first.length <= 40 && !/[\d.$]/.test(first)) {
      title = first;
      text = text.slice(text.indexOf("\n"));
    } else {
      const asked = text.match(new RegExp("^(?:" + ASKING + ")?(?:the |some |my |a |an )?prints?(?: options?| sizes?| prices?| info(?:rmation)?)?(?: available)?" +
        "(?:\\s+(?:to|on|for|in)\\s+(?:the |my )?(?:website|site|page|shop|store))?\\s*(?::|-|,|that says|saying|(?=[$\\d])|[.!?]*$)\\s*", "i"));
      text = asked ? text.slice(asked[0].length) : text.replace(new RegExp("^" + ASKING, "i"), "");
    }
    title = title.replace(/^(?:the|my|a|an|some)\s+/i, "").trim();
    if (!text.trim() && title.split(/\s+/).length > 5) { text = title; title = "News"; }
    text = text.replace(/^(?:[\s:,.-]|that says\b|saying\b|with\b)+/i, "").trim();
    return {
      rest: raw.slice(0, start) + " " + raw.slice(end),
      go: { to: "sections", title: title ? sentenceCase(title) : "Print options", text: sentenceCase(text) }
    };
  }

  /* ---------- Reading the whole request ---------- */

  function understand(request, pieces, picks) {
    const answers = (picks || []).slice();
    const result = { changes: [], choose: null, skipped: [], go: null };
    const quotes = [];
    const section = takeSection(String(request || "").replace(/[“”]/g, "\"").replace(/[‘’]/g, "'"), pieces);
    const hold = (all, before, words) => { quotes.push(words); return before + "\uE000" + (quotes.length - 1) + "\uE001"; };
    let text = (section ? section.rest : String(request || "")).replace(/[“”]/g, "\"").replace(/[‘’]/g, "'").replace(/[–—]/g, " - ").replace(/[^\S\n]+/g, " ").trim()
      .replace(/(^|[\s:(,])"([^"\n]*[a-z][^"\n]*)"/gi, hold).replace(/(^|[\s:(])'([^'\n]*[a-z][^'\n]*)'(?=[\s.,;!?)]|$)/gi, hold);
    const back = (words) => words.replace(/\uE000(\d+)\uE001/g, (all, n) => "“" + quotes[n] + "”");

    if (/^(please )?(undo|revert)\b|\bundo (that|it|this|the last|my last)\b/i.test(text)) { result.go = { to: "undo" }; return result; }
    // Free text runs on to the next line, unless the next sentence gives another instruction.
    const lines = [];
    text.split(/\n+/).forEach((line) => {
      line.replace(/([.!?;])\s+(?!(?:tall|wide|long|high|across|by|x)\b)/gi, "$1\n").split("\n").forEach((sentence) => {
        const last = lines[lines.length - 1];
        const free = last && last.free && !/\b(make|mark|set|change|hide|delete|remove|move|put|rename|lower|raise|sold|price)\b|\$/i.test(sentence);
        if (free) { last.text += " " + sentence; return; }
        lines.push({ text: sentence, free: /\b(description|wording)\b[^:]*(:|\b(to|say|says|read)\b)|\b(say|mention|write)\b/i.test(sentence) });
      });
      if (lines.length && /\S/.test(line)) lines[lines.length - 1].text = lines[lines.length - 1].text.trim();
    });

    result.go = takeNew(lines, quotes, pieces) || (section && section.go);

    const made = new Map();
    let last = null;      // The pieces "it" means.
    let stopped = false;

    const say = (words) => { const shown = back(words).replace(/\s+/g, " ").replace(/^[\s,;:-]+|[\s,;:.-]+$/g, ""); if (shown) result.skipped.push(shown); };
    const change = (id) => { if (!made.has(id)) made.set(id, { piece: id }); return made.get(id); };

    // Adds what was asked for to each piece. Returns false when it doesn't fit the piece.
    function use(ids, actions) {
      let fits = true;
      ids.forEach((id) => {
        const piece = pieces.find((one) => one.id === id);
        if (actions.keep) return;
        const set = {};
        if (actions.delete) set.delete = true;
        ["status", "size", "title", "position", "featured"].forEach((name) => { if (name in actions) set[name] = actions[name]; });
        if ("price" in actions) set.price = "$" + (Number.isInteger(actions.price) ? actions.price : actions.price.toFixed(2));
        if (actions.shift) {
          const now = Number(String((made.get(id) || {}).price || piece.price || "").replace(/[$,]/g, ""));
          const next = actions.shift.percent ? Math.round(now * (1 + actions.shift.by / 100)) : Math.round((now + actions.shift.by) * 100) / 100;
          if (now > 0 && next > 0) set.price = "$" + (Number.isInteger(next) ? next : next.toFixed(2)); else fits = false;
        }
        if (actions.description) {
          const now = (made.get(id) || {}).description || piece.description || "";
          const extra = actions.description.text;
          if (!actions.description.add || !now) set.description = extra;
          else if (!now.toLowerCase().includes(extra.toLowerCase().replace(/[.!?]+$/, ""))) set.description = ended(now.trim()) + " " + extra;
        }
        if (Object.keys(set).length) Object.assign(change(id), set);
      });
      return fits;
    }

    for (const line of lines) {
      if (stopped) break;
      const acts = [];
      const sentence = digits(takeText(line.text, quotes, acts, pieces)).replace(/-/g, " ");
      const parts = partsOf(sentence);
      const names = findNames(parts, pieces);
      const inName = new Set();
      names.forEach((name) => { for (let n = name.from; n < name.to; n += 1) inName.add(n); });

      // Each group is some pieces and what to do with them.
      const signal = (part) => /^(money|percent|size|number|act)$/.test(part.kind) || /^(sold|hide|hidden|delete|deleted|remove|removed|erase|stays?|available|unhide)$/.test(part.low);
      const groups = [];
      let group = null;
      const open = (cut) => { group = { names: [], parts: [], cut: cut, first: "" }; groups.push(group); };
      open(false);
      parts.forEach((part, n) => {
        const name = names.find((one) => one.from === n);
        if (name) {
          // "The star should be 175 the bouquet 39" has no commas, so a new name after an amount starts a new group.
          if (group.names.length && group.first === "name" && group.signal) open(false);
          group.names.push(name);
          group.first = group.first || "name";
        }
        if (inName.has(n)) return;
        part.close = inName.has(n - 1);
        // "3 lobsters" is how many, but "should be 45 lobster" is a price and then the next piece.
        part.counts = part.kind === "number" && part.value < 13 && inName.has(n + 1) && !(n && /^(be|to|at|for|is|now|only|just|price|cost|costs)$/.test(parts[n - 1].low));
        if (part.kind === "stop") { open(true); return; }
        if (signal(part)) {
          if (group.names.length && group.first === "signal" && group.signal && group.after) open(false);
          group.first = group.first || "signal";
          group.signal = true;
          group.after = group.names.length > 0;
        }
        group.parts.push(part);
      });

      groups.forEach((one) => { one.actions = readActions(one.parts, acts, pieces.length); });
      const asks = groups.some((one) => one.actions.any);
      let waiting = [];     // Pieces named before anything was said about them.
      let previous = null;  // What the last group asked for.
      for (const one of groups) {
        if (!one.names.length && !one.parts.length) continue;
        const actions = one.actions;
        const strange = one.parts.filter((part) => part.kind === "word" && !known(part.low) && part.low.length > 1);
        const shownAs = () => {
          const spots = one.parts.map((part) => [part.at, part.end]).concat(one.names.map((name) => [parts[name.shown].at, parts[name.to - 1].end]));
          return sentence.slice(Math.min.apply(null, spots.map((spot) => spot[0])), Math.max.apply(null, spots.map((spot) => spot[1])))
            .replace(/\uE002(\d+)\uE003/g, (all, n) => "“" + acts[n].text + "”");
        };

        // Photos can't be changed from a sentence, so the piece's own window opens instead.
        const words = " " + one.parts.map((part) => part.low).join(" ") + " ";
        const photo = / (photos?|pics?|images?|pictures?) /.test(words) && / (change|replace|swap|add|new|upload|update|different|better|retake|remove|delete|turn|rotate|crop|another|more) /.test(words) &&
          !("price" in actions) && !("size" in actions) && !("featured" in actions);

        let ids = [];
        for (const name of one.names) {
          let chosen = name.ids;
          if (chosen.length > 1 && !name.many) {
            if (!asks && !photo) { one.dropped = true; continue; }
            const answer = answers.shift();
            if (!answer) {
              result.choose = { words: sentence.slice(parts[name.shown].at, parts[name.to - 1].end), options: chosen };
              stopped = true;
              break;
            }
            chosen = answer;
            if (!answer.length) one.dropped = true;
          }
          ids = ids.concat(chosen);
        }
        if (stopped) break;
        if (one.dropped && !ids.length) { say(shownAs()); continue; }

        if (!one.names.length) {
          const kind = / (all|every)( of)?( the| my)? wall art /.test(words) ? "Wall art" : / (all|every)( of)?( the| my)? objects? /.test(words) ? "Objects" : "";
          const plainly = Object.keys(actions).filter((name) => actions[name] && name !== "any").every((name) => /^(price|shift|status)$/.test(name));
          if ((kind || / (everything|all (the |my |of the )?(pieces|prices|art|artwork|items|listings|paintings)|every (piece|item|painting)|all of (it|them)) /.test(words)) && actions.any) {
            if (!plainly) { say(shownAs()); continue; }
            ids = pieces.filter((piece) => piece.hidden !== true && ("status" in actions || piece.sold !== true) && (!kind || piece.category === kind)).map((piece) => piece.id);
          } else if (actions.any && strange.length && !(last && / (it|its|it's|this|that|them|they|these|those) /.test(words))) {
            // It names something that isn't in the shop, so ask instead of changing the last piece.
            const hint = strange.map((part) => part.low);
            let options = pieces.filter((piece) => hint.some((word) => word.length > 3 && titleWords({ title: piece.title + " " + (piece.description || "") + " " + (piece.alt || "") }).some((said) => stem(said) === stem(word)))).map((piece) => piece.id);
            const reason = / (because|since|so) /.test(words) || last && strange.length > 3;
            if (!reason) {
              if (options.length !== 1) {
                const answer = answers.shift();
                if (!answer) {
                  if (!options.length || options.length > 6) options = pieces.map((piece) => piece.id);
                  result.choose = { words: sentence.slice(strange[0].at, strange[strange.length - 1].end), options: options };
                  stopped = true;
                  break;
                }
                options = answer;
              }
              if (!options.length) { say(shownAs()); continue; }
              ids = options;
            }
          }
        }

        if (photo) {
          const target = ids.length ? ids : last || [];
          if (target.length === 1 && !result.go) { result.go = { to: "photo", piece: target[0] }; last = target; continue; }
          say(shownAs());
          continue;
        }

        if (!actions.any) {
          if (ids.length) { waiting = waiting.concat(ids); one.ids = ids; if (strange.length || actions.unclear) say(shownAs()); }
          else if (strange.length || actions.unclear || one.parts.some((part) => /^(photo|photos|image|images|email|venmo|zelle|paypal|payment)$/.test(part.low))) say(shownAs());
          continue;
        }

        if (!ids.length && !waiting.length && !last && actions.description) {
          const inside = findNames(partsOf(actions.description.text), pieces);
          if (inside.length === 1 && inside[0].ids.length === 1) ids = inside[0].ids;
        }
        if (!ids.length && !waiting.length && !last) {
          const answer = answers.shift();
          if (!answer) {
            result.choose = { words: "", options: pieces.map((piece) => piece.id) };
            stopped = true;
            break;
          }
          if (!answer.length) { say(shownAs()); continue; }
          ids = answer;
        }
        // "The golden fish and the handbag are sold" is about both.
        const target = ids.length ? waiting.concat(ids) : waiting.length ? waiting : last;
        waiting = [];
        if (!use(target, actions)) say(shownAs());
        last = target;
        previous = actions;
      }
      if (stopped) break;
      // "Hide the golden fish and the handbag" is about both, too.
      if (waiting.length) {
        if (previous && !previous.title && !previous.description) use(waiting, previous);
        else if (!result.skipped.length && !result.go) say(sentence.replace(/\uE002(\d+)\uE003/g, (all, n) => acts[n].text));
        last = waiting;
      }
    }

    const whole = " " + text.toLowerCase() + " ";
    if (!stopped && !made.size && !result.go) {
      if (/\b(e-?mail|venmo|zelle|paypal|cash ?app|payments?)\b/.test(whole)) result.go = { to: "contact" };
      else if (/\b(about me|meet the artist|my (story|bio)|artist'?s? (text|words|photo|story))\b/.test(whole)) result.go = { to: "about" };
      if (result.go) result.skipped = [];
    }
    if (!stopped) result.changes = Array.from(made.values());
    if (!stopped && !result.changes.length && !result.go && !result.skipped.length && last === null) say(text);
    return result;
  }

  root.readPlainWords = understand;
  if (typeof module !== "undefined") module.exports = understand;
})(typeof window === "undefined" ? globalThis : window);
