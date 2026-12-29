/*
  Sea Sourced Arts: the edit page.
  Every save is one commit to the website's GitHub repository, made with the key in the
  private link. The website updates itself about a minute later.
*/
(function () {
  "use strict";

  const REPO = "zachs2198/sea-sourced-arts";
  const BRANCH = "main";
  const AUTHOR = { name: "zachs2198", email: "221756322+zachs2198@users.noreply.github.com" };
  const PAGE = location.origin + location.pathname;
  const KEY_NAME = "sea-sourced-arts:edit-key";
  const DRAFT_NAME = "sea-sourced-arts:edit-draft";
  const ASK_NAME = "sea-sourced-arts:edit-ask";
  const STAMP = "Saved on the edit page.";   // Marks the commits that can be undone here.
  const $ = (id) => document.getElementById(id);

  let key = "";
  let shop = null;        // The catalog as it is on GitHub.
  let loadedAt = 0;
  let saving = 0;
  const fresh = new Map(); // Photos added on this page, which may not be on the website yet.

  // An error with words that make sense to the person using the page.
  class Problem extends Error {
    constructor(words, status) { super(words); this.status = status || 0; }
  }

  // Browsers can block storage, so nothing here may depend on it.
  function recall(store, name) {
    try { return window[store].getItem(name) || ""; } catch (error) { return ""; }
  }
  function remember(store, name, value) {
    try {
      if (value) window[store].setItem(name, value);
      else window[store].removeItem(name);
    } catch (error) { /* The page still works without it. */ }
  }

  function el(tag, className, content) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (content) node.textContent = content;
    return node;
  }

  function button(className, content, onClick) {
    const node = el("button", className, content);
    node.type = "button";
    node.addEventListener("click", onClick);
    return node;
  }

  function showProblem(id, error) {
    const words = !error ? "" : error instanceof Problem ? error.message : "Something went wrong. Refresh this page and try again.";
    if (error && !(error instanceof Problem)) console.error(error);
    $(id).textContent = words;
    $(id).hidden = !words;
  }

  /* ---------- GitHub ---------- */

  async function github(method, path, body) {
    const stop = new AbortController();
    const timer = setTimeout(() => stop.abort(), 90000);
    const raw = path.startsWith("/contents/");
    let reply, words;
    try {
      reply = await fetch("https://api.github.com/repos/" + REPO + path, {
        method: method,
        cache: "no-store",
        signal: stop.signal,
        headers: {
          Authorization: "Bearer " + key,
          Accept: raw ? "application/vnd.github.raw+json" : "application/vnd.github+json"
        },
        body: body ? JSON.stringify(body) : undefined
      });
      words = await reply.text();
    } catch (error) {
      throw new Problem("The internet connection dropped, so that didn’t finish. Check it and try again.");
    } finally {
      clearTimeout(timer);
    }
    if (reply.ok) return raw ? words : JSON.parse(words);
    if (reply.status === 401) throw new Problem("This private link has stopped working. Ask for a new one.", 401);
    if (reply.status === 429 || (reply.status === 403 && /rate limit/i.test(words))) {
      throw new Problem("GitHub, which runs the website, is busy. Wait a few minutes and try again.", 429);
    }
    if (reply.status === 403 || reply.status === 404) throw new Problem("This private link isn’t allowed to do that. Ask for a new one.", reply.status);
    if (reply.status < 500) throw new Problem("That didn’t save. Refresh this page and try again.", reply.status);
    throw new Problem("GitHub, which runs the website, isn’t answering. Wait a few minutes and try again.", reply.status);
  }

  /* ---------- Reading and writing catalog.js ---------- */

  const HEADER = [
    "/*",
    "  SEA SOURCED ARTS: THE CATALOG",
    "  The edit page changes this file, so get the latest version (git pull) before",
    "  changing it by hand. Keep the quotation marks and commas where they are.",
    "",
    "  contactEmail is where buyers write, and everyone can see it. payWith says how they pay.",
    "  featured lists the ids shown in the large photo at the top of the page.",
    "  artistText is the text under \"Meet the Artist\", one paragraph per line.",
    "  sections go under the art, such as print options. Each has a title and its text.",
    "  pieces are shown in this order. In each piece:",
    "    id never changes, because visitors' saved hearts use it.",
    "    image is the main photo, and photos lists more of the same piece. The files are",
    "    in assets, with small copies in assets/thumbs.",
    "    heroImage is an optional wide photo for the top of the page.",
    "    photoFocus is the part of the main photo to keep when it's cropped: across, then down.",
    "    alt describes the main photo for people who can't see it.",
    "    sold true means sold. hidden true keeps the piece off the website.",
    "    sample true means preview art that can't be bought.",
    "    checkoutUrl is an optional https:// payment link that replaces the email button.",
    "*/",
    "", ""
  ].join("\n");

  function write(catalog) {
    return HEADER + "window.SEA_SOURCED_ARTS = " + JSON.stringify(catalog, null, 2)
      .replace(/</g, "\\u003c").replace(/\u2028/g, "\\u2028").replace(/\u2029/g, "\\u2029") + ";\n";
  }

  // Runs the file the way the website does, so any version the website can read works here too.
  function read(text) {
    return new Promise((done, fail) => {
      const script = el("script");
      const address = URL.createObjectURL(new Blob([text], { type: "text/javascript;charset=utf-8" }));
      script.onload = script.onerror = () => {
        const found = window.SEA_SOURCED_ARTS;
        window.SEA_SOURCED_ARTS = undefined;
        URL.revokeObjectURL(address);
        script.remove();
        if (found && Array.isArray(found.pieces)) done(JSON.parse(JSON.stringify(found)));
        else fail(new Problem("The file that lists the pieces has a mistake in it, so this page can’t open it. Ask whoever set up the website to fix catalog.js."));
      };
      script.src = address;
      document.head.append(script);
    });
  }

  async function latest() {
    const head = (await github("GET", "/git/ref/heads/" + BRANCH)).object.sha;
    const text = await github("GET", "/contents/catalog.js?ref=" + head);
    return { head: head, text: text, catalog: await read(text) };
  }

  /* ---------- Checking what was typed ---------- */

  function oneLine(value) {
    return (typeof value === "string" || typeof value === "number" ? String(value) : "")
      .replace(/[\s\u0000-\u001f\u007f]+/g, " ").trim();
  }

  function manyLines(value) {
    return (typeof value === "string" ? value : "").replace(/\r\n?/g, "\n")
      // Text copied from ChatGPT can have symbols for headings, bold words and lists.
      .replace(/^ {0,3}#{1,6} +/gm, "").replace(/(\*\*|__)(?=\S)(.+?)\1/g, "$2").replace(/`+/g, "").replace(/^[ \t]*[*-] +/gm, "• ")
      .replace(/[\u0000-\u0009\u000b-\u001f\u007f]+/g, " ").replace(/ *\n */g, "\n").trim();
  }

  function tidyPrice(value) {
    const found = value.replace(/\s*(dollars?|usd|bucks)\.?$/i, "").match(/^\$?\s?(\d[\d,]*)(\.\d{1,2})?$/);
    if (!found) return value;
    const cents = Number(found[2] || 0) ? found[2].padEnd(3, "0") : "";
    return "$" + Number(found[1].replace(/,/g, "")).toLocaleString("en-US") + cents;
  }

  function tidySize(value) {
    const bare = value.replace(/["”″]|\b(inches|inch|in)\b\.?/gi, " ")
      .replace(/(\d)\s*(?:x|×|by)\s*(?=\d)/gi, "$1 x ").replace(/\s+/g, " ").trim();
    return /^(about )?\d+(\.\d+)?( x \d+(\.\d+)?)*$/i.test(bare) ? bare + (/^(about )?1$/i.test(bare) ? " inch" : " inches") : value;
  }

  const TEXT = {
    title: { label: "Name", max: 80 },
    price: { label: "Price", max: 40, tidy: tidyPrice },
    dimensions: { label: "Size", max: 60, tidy: tidySize },
    description: { label: "Description", max: 1500, long: true },
    alt: { label: "Photo description", max: 400, long: true }
  };

  function readText(name, value) {
    const rule = TEXT[name];
    let words = rule.long ? manyLines(value) : oneLine(value);
    if (rule.tidy) words = rule.tidy(words);
    if (rule.long) words = words.replace(/([a-z][.!?])(?=[A-Z][a-z])/g, "$1 ");
    if (name === "title" && !words) throw new Problem("Add a name for the piece.");
    if (words.length > rule.max) throw new Problem(rule.label + " is too long. Keep it under " + rule.max + " characters.");
    if (/<[a-z!/?]/i.test(words)) throw new Problem(rule.label + " has code in it. Use plain words.");
    return words;
  }

  function safeEmail(value) {
    const address = oneLine(value);
    return /^[a-z0-9][a-z0-9._+-]*@([a-z0-9-]+\.)+[a-z]{2,}$/i.test(address) ? address : "";
  }

  function slug(words) {
    return words.normalize("NFKD").replace(/[\u0300-\u036f'’]/g, "").toLowerCase()
      .replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 50) || "piece";
  }

  function statusOf(piece) {
    return piece.hidden === true ? "hidden" : piece.sold === true ? "sold" : "for sale";
  }

  function findPiece(catalog, called) {
    const name = oneLine(called).toLowerCase();
    return name && (catalog.pieces.find((piece) => piece.id === name)
      || catalog.pieces.find((piece) => slug(piece.title) === slug(name) || piece.id === slug(name)));
  }

  /* ---------- Changing the catalog ---------- */

  /*
    A change is one of these:
      { id, set: { title, price, dimensions, description, alt, category, status, featured, position, photos } }
      { isNew: true, set: { ... } }
      { id, remove: true }
      { site: { artistText, artistPhoto, sections, contactEmail, payWith } }
    They're applied to the newest catalog, so nobody else's changes are lost.
  */
  function apply(catalog, changes) {
    const next = JSON.parse(JSON.stringify(catalog));
    if (!Array.isArray(next.featured)) next.featured = [];
    changes.forEach((change) => {
      if (change.site) { Object.assign(next, change.site); return; }

      let piece = next.pieces.find((one) => one.id === change.id);
      if (change.isNew) {
        const base = slug(change.set.title);
        let id = base;
        for (let n = 2; next.pieces.some((one) => one.id === id); n += 1) id = base + "-" + n;
        piece = {
          title: "", id: id, image: "", photos: [], alt: "", category: "Wall art", description: "",
          dimensions: "", price: "", sold: false, sample: false, checkoutUrl: ""
        };
        next.pieces.unshift(piece);
      }
      if (!piece) throw new Problem("That piece isn’t in the shop any more. Refresh this page to see the latest.");

      if (change.remove) {
        next.pieces.splice(next.pieces.indexOf(piece), 1);
        next.featured = next.featured.filter((id) => id !== piece.id);
        return;
      }

      const set = change.set;
      Object.keys(TEXT).concat("category").forEach((name) => { if (name in set) piece[name] = set[name]; });
      if (set.photos) {
        // The wide photo and the crop belong to the old main photo.
        if (set.photos[0] !== piece.image) { delete piece.heroImage; delete piece.photoFocus; }
        piece.image = set.photos[0] || "";
        piece.photos = set.photos.slice(1);
      }
      if (set.status) {
        piece.sold = set.status === "sold";
        piece.sample = false;
        piece.hidden = set.status === "hidden";
      }
      // A piece with no photo waits until it has one.
      if (!piece.image) piece.hidden = true;
      if (!piece.hidden) delete piece.hidden;
      if ("featured" in set) {
        next.featured = next.featured.filter((id) => id !== piece.id).concat(set.featured ? piece.id : []);
      }
      if (set.position) {
        next.pieces.splice(next.pieces.indexOf(piece), 1);
        next.pieces.splice(set.position - 1, 0, piece);
      }
    });
    return next;
  }

  // Lists what's different in plain words: a short version for the record and a full one to check.
  function compare(before, after, changes) {
    const found = [];
    const sentence = (words) => words.charAt(0).toUpperCase() + words.slice(1);
    const wasUp = before.featured || [];

    after.pieces.forEach((piece, index) => {
      const old = before.pieces.find((one) => one.id === piece.id);
      const was = old || { title: "", photos: [], image: "", category: piece.category };
      const lines = [];
      const add = (brief, full) => lines.push({ brief: brief, full: full || sentence(brief) });

      Object.keys(TEXT).forEach((name) => {
        const from = was[name] || "";
        const to = piece[name] || "";
        const label = TEXT[name].label;
        if (from === to || (!old && name === "title")) return;
        if (TEXT[name].long) add("new " + label.toLowerCase(), to ? label + ": " + to : label + " removed");
        else add(label.toLowerCase() + " " + (to || "removed") + (from ? " (was " + from + ")" : ""), label + ": " + (to || "removed") + (from ? " (was " + from + ")" : ""));
      });
      if (piece.category !== was.category) add("now in " + piece.category);
      if (statusOf(piece) !== statusOf(was) && piece.image) {
        add({ sold: "now sold", hidden: "hidden from the website", "for sale": was.sold ? "for sale again" : "back on the website" }[statusOf(piece)]);
      }
      if ([piece.image].concat(piece.photos || []).join("|") !== [was.image].concat(was.photos || []).join("|")) add(old ? "photos changed" : "photos added");
      if (after.featured.includes(piece.id) !== wasUp.includes(piece.id)) {
        add(after.featured.includes(piece.id) ? "now in the big photo at the top" : "no longer in the big photo at the top");
      }
      if (old && changes.some((change) => change.id === piece.id && change.set && change.set.position)
        && before.pieces.indexOf(old) !== index) add("moved to number " + (index + 1));
      const needsPhoto = !piece.image && (!old || changes.some((change) => change.id === piece.id));
      if (needsPhoto) add("", "It needs a photo before it shows on the website. Add one on this page.");
      if (!old || lines.length) found.push({ title: piece.title, image: piece.image, isNew: !old, needsPhoto: needsPhoto, lines: lines });
    });

    before.pieces.forEach((old) => {
      if (!after.pieces.some((piece) => piece.id === old.id)) found.push({ title: old.title, image: old.image, lines: [{ brief: "deleted", full: "Deleted from the website" }] });
    });

    const about = [];
    if ((before.artistText || []).join("\n\n") !== (after.artistText || []).join("\n\n")) {
      about.push({ brief: "new text", full: "New text: " + (after.artistText || []).join("\n\n") });
    }
    if (before.artistPhoto !== after.artistPhoto) about.push({ brief: "new photo", full: "New photo" });
    if (about.length) found.push({ title: "Meet the Artist", lines: about });
    const had = before.sections || [];
    const has = after.sections || [];
    has.forEach((one) => {
      const old = had.find((other) => other.title === one.title);
      if (!old) found.push({ title: one.title, lines: [{ brief: "added", full: one.text }] });
      else if (old.text !== one.text) found.push({ title: one.title, lines: [{ brief: "new words", full: one.text }] });
    });
    had.forEach((old) => {
      if (!has.some((one) => one.title === old.title)) found.push({ title: old.title, lines: [{ brief: "removed", full: "Removed from the website" }] });
    });
    if (before.contactEmail !== after.contactEmail || before.payWith !== after.payWith) {
      found.push({ title: "Email and payment", lines: [{ brief: "updated", full: "Updated" }] });
    }
    return found;
  }

  // One line for the list of changes, which is public.
  function summary(found) {
    const parts = found.map((one) => (one.isNew ? "New piece, " : "") + one.title + (one.isNew ? "" : ": " + one.lines.map((line) => line.brief).filter(Boolean).join(", ")));
    const words = parts.slice(0, 3).join("; ") + (parts.length > 3 ? "; and " + (parts.length - 3) + " more" : "");
    return words.replace(/[@#]/g, "").replace(/\s+/g, " ").slice(0, 200);
  }

  /* ---------- Saving ---------- */

  // Saves take turns, because ChatGPT and the person can both ask for one.
  let turn = Promise.resolve();
  function inTurn(job) {
    const mine = turn.then(job);
    turn = mine.catch(() => {});
    return mine;
  }

  // Makes one commit. build gets the newest catalog and returns { text, words, found }.
  function commit(build, photos, progress) {
    return inTurn(async () => {
      saving += 1;
      try {
        const files = [];
        for (let n = 0; n < photos.length; n += 1) {
          if (progress) progress(photos.length > 1 ? "Saving photo " + (n + 1) + " of " + photos.length + "…" : "Saving the photo…");
          for (const size of ["full", "small"]) {
            const blob = await github("POST", "/git/blobs", { content: photos[n][size], encoding: "base64" });
            files.push({ path: (size === "full" ? "assets/" : "assets/thumbs/") + photos[n].name, mode: "100644", type: "blob", sha: blob.sha });
          }
        }
        if (progress) progress("Saving…");
        for (let tries = 0; tries < 5; tries += 1) {
          const now = await latest();
          const made = build(now.catalog);
          if (made.text === write(now.catalog)) {
            shop = now.catalog;
            render();
            return { same: true };
          }
          const base = (await github("GET", "/git/commits/" + now.head)).tree.sha;
          const tree = await github("POST", "/git/trees", {
            base_tree: base,
            tree: [{ path: "catalog.js", mode: "100644", type: "blob", content: made.text }].concat(files)
          });
          const saved = await github("POST", "/git/commits", {
            message: made.words + "\n\n" + STAMP, tree: tree.sha, parents: [now.head], author: AUTHOR, committer: AUTHOR
          });
          try {
            await github("PATCH", "/git/refs/heads/" + BRANCH, { sha: saved.sha, force: false });
          } catch (error) {
            // Either someone else saved first, or it worked and the reply got lost.
            const head = (await github("GET", "/git/ref/heads/" + BRANCH)).object.sha;
            if (head === now.head) throw error;
            if (head !== saved.sha) continue;
          }
          shop = await read(made.text);
          loadedAt = Date.now();
          photos.forEach((photo) => fresh.set(photo.name, photo.url));
          render();
          watch(made, saved.sha);
          return { found: made.found };
        }
        throw new Problem("Someone else is saving at the same time. Wait a minute and try again.");
      } finally {
        saving -= 1;
      }
    });
  }

  function save(changes, photos, progress) {
    return commit((catalog) => {
      const next = apply(catalog, changes);
      const found = compare(catalog, next, changes);
      return { text: write(next), words: summary(found) || "Update the catalog", found: found };
    }, photos || [], progress);
  }

  // The newest changes saved on this page. Work done on the website itself isn't listed.
  async function changesHere() {
    const list = await github("GET", "/commits?sha=" + BRANCH + "&path=catalog.js&per_page=30");
    return list.map((one, index) => ({
      sha: one.sha, newest: !index, date: new Date(one.commit.committer.date),
      words: one.commit.message.split("\n")[0], here: one.commit.message.includes(STAMP)
    })).filter((one) => one.here).slice(0, 12);
  }

  // Puts the catalog back to how it was just before one saved change.
  async function undo(sha) {
    const old = await github("GET", "/git/commits/" + sha);
    if (!old.parents.length) throw new Problem("That’s the very first version, so there’s nothing before it.");
    const text = await github("GET", "/contents/catalog.js?ref=" + old.parents[0].sha);
    const before = await read(text);
    const words = "Undo: " + old.message.split("\n")[0].replace(/^(Undo: )+/, "").slice(0, 190);
    return commit(() => ({ text: write(before), words: words, found: [], undone: true }), []);
  }

  /* ---------- The message along the bottom ---------- */

  let latestSave = "";

  function say(words, options) {
    const extra = options || {};
    $("status").textContent = words;
    $("bar").hidden = !words;
    $("bar-words").textContent = words;
    $("bar-see").hidden = !extra.see;
    $("bar-undo").hidden = !extra.undo;
  }

  // Shows the newest save near the top, so it's easy to see whether a change went through.
  function showLatest(words, date) {
    const days = Math.round((new Date().setHours(0, 0, 0, 0) - new Date(date).setHours(0, 0, 0, 0)) / 86400000);
    const day = days < 1 ? "today" : days === 1 ? "yesterday" : new Intl.DateTimeFormat("en-US", { month: "long", day: "numeric" }).format(date);
    const time = new Intl.DateTimeFormat("en-US", { hour: "numeric", minute: "2-digit" }).format(date);
    $("latest").replaceChildren(el("b", "", "Last saved " + day + " at " + time), el("span", "", words));
    $("latest").hidden = false;
  }

  function loadLatest() {
    changesHere().then((list) => { if (list.length && !latestSave) showLatest(list[0].words, list[0].date); }).catch(() => {});
  }

  // Waits for the website to show the save, then says so.
  async function watch(made, sha) {
    latestSave = sha;
    showLatest(made.words, new Date());
    if (made.found.some((one) => one.needsPhoto)) {
      say("Saved. Add a photo to put the piece on the website.", { undo: true });
      return;
    }
    say((made.undone ? "Undone" : "Saved") + ". The website will show it in about a minute.", { undo: true });
    for (let n = 0; n < 40; n += 1) {
      await new Promise((done) => setTimeout(done, 6000));
      if (latestSave !== sha) return;
      try {
        const live = await fetch("../catalog.js?" + Date.now(), { cache: "no-store" });
        if (live.ok && await live.text() === made.text) {
          // Clears this browser's old copy, so "See it" shows the new one.
          await fetch("../catalog.js", { cache: "reload" });
          if (latestSave === sha) say("It’s on the website now.", { see: true, undo: true });
          return;
        }
      } catch (error) { /* Try again shortly. */ }
    }
    if (latestSave === sha) say("Saved, but the website is slow to update today. Check it again in a few minutes.", { see: true, undo: true });
  }

  async function undoFrom(sha) {
    latestSave = "";
    say("Undoing…");
    try {
      const result = await undo(sha);
      if (result.same) say("That was already undone.");
      if ($("history").open) showHistory();
    } catch (error) {
      say(error instanceof Problem ? error.message : "That didn’t work. Refresh this page and try again.");
    }
  }

  $("bar-undo").addEventListener("click", () => undoFrom(latestSave));

  /* ---------- The list of pieces ---------- */

  function photoAddress(name, small) {
    return fresh.get(name) || "../assets/" + (small ? "thumbs/" : "") + encodeURIComponent(name);
  }

  function photo(name, alt) {
    const frame = el("span", "photo" + (name ? "" : " missing"));
    const img = el("img");
    img.alt = alt || "";
    img.loading = "lazy";
    // Tries the small copy, then the full photo. A photo saved a moment ago may not be
    // on the website yet, so it keeps trying for a few minutes.
    let tries = 0;
    img.onload = () => frame.classList.remove("missing", "late");
    img.onerror = () => {
      const full = photoAddress(name);
      tries += 1;
      if (tries === 1) { img.src = full; return; }
      frame.classList.add("missing", "late");
      if (tries < 14) setTimeout(() => { if (frame.isConnected) img.src = full + "?" + Date.now(); }, 15000);
    };
    if (name) img.src = photoAddress(name, true);
    frame.append(img);
    return frame;
  }

  function arrow() {
    const ns = "http://www.w3.org/2000/svg";
    const svg = document.createElementNS(ns, "svg");
    const use = document.createElementNS(ns, "use");
    svg.setAttribute("class", "icon");
    svg.setAttribute("aria-hidden", "true");
    use.setAttribute("href", "#i-next");
    svg.append(use);
    return svg;
  }

  function render() {
    $("rows").replaceChildren(...shop.pieces.map((piece) => {
      const row = el("li", statusOf(piece) === "for sale" ? "" : "off");
      const open = button("", "", () => openPiece(piece.id));
      const words = el("span");
      const facts = el("span", "facts", [piece.price, piece.dimensions].filter(Boolean).join(" · "));
      const state = !piece.image ? "Needs a photo" : { sold: "Sold", hidden: "Hidden" }[statusOf(piece)];
      if (state) facts.prepend(el("em", "", state), facts.textContent ? " · " : "");
      open.dataset.piece = piece.id;
      open.setAttribute("aria-haspopup", "dialog");
      words.append(el("b", "", piece.title), facts);
      open.append(photo(piece.image), words, arrow());
      row.append(open);
      return row;
    }));
    if (!$("sections").open) fillSections();
    if (!$("about").open) fillAbout();
    if (!$("contact").open) fillContact();
  }

  /* ---------- Windows ---------- */

  // The phone's back button closes the window that's open instead of leaving the page.
  function openWindow(dialog, heading) {
    const first = !document.querySelector("dialog[open]");
    dialog.showModal();
    dialog.scrollTop = 0;
    document.body.classList.add("locked");
    heading.focus({ preventScroll: true });
    if (first && !(history.state && history.state.open)) history.pushState({ open: true }, "");
  }

  [$("piece"), $("crop")].forEach((dialog) => {
    dialog.addEventListener("close", () => {
      if (dialog.open) return;
      // Browsers let a second Escape close a window without asking.
      if (dialog.id === "crop" && fit) closeCrop(null);
      if (dialog.id === "piece") editing = null;
      if (document.querySelector("dialog[open]")) return;
      document.body.classList.remove("locked");
      if (history.state && history.state.open) history.back();
    });
  });

  window.addEventListener("popstate", () => {
    if (history.state && history.state.open) return;
    if ($("crop").open) closeCrop(null);
    else if ($("piece").open) closePiece();
    if (document.querySelector("dialog[open]")) history.pushState({ open: true }, "");
  });

  /* ---------- One piece ---------- */

  let editing = null;

  function chosen(name) {
    const choice = document.querySelector('input[name="' + name + '"]:checked');
    return choice ? choice.value : "";
  }
  function choose(name, value) {
    document.querySelectorAll('input[name="' + name + '"]').forEach((choice) => { choice.checked = choice.value === value; });
  }

  function formNow() {
    return {
      title: $("f-title").value, price: $("f-price").value, dimensions: $("f-dimensions").value,
      description: $("f-description").value, alt: $("f-alt").value,
      category: chosen("category"), status: chosen("status"),
      featured: $("f-featured").checked, position: Number($("f-position").value),
      photos: editing.photos.map((one) => one.name)
    };
  }

  function openPiece(id, draft, note) {
    const piece = shop.pieces.find((one) => one.id === id);
    const from = piece || { title: "", category: "Wall art", image: "", photos: [] };
    const others = shop.pieces.filter((one) => one !== piece);
    editing = {
      id: piece ? piece.id : "",
      photos: [from.image].concat(from.photos || []).filter(Boolean).map((name) => ({ name: name }))
    };

    Object.keys(TEXT).forEach((name) => { $("f-" + name).value = from[name] || ""; });
    choose("category", from.category);
    choose("status", statusOf(from));
    $("f-featured").checked = !!piece && (shop.featured || []).includes(piece.id);
    $("f-position").replaceChildren(new Option("First", 1), ...others.map((one, index) => new Option("After " + one.title, index + 2)));
    $("f-position").value = piece ? shop.pieces.indexOf(piece) + 1 : 1;
    editing.start = formNow();
    // A piece that was only waiting for its photo goes on the website once it has one.
    if (!from.image) choose("status", "for sale");
    editing.opened = JSON.stringify(formNow());

    $("piece-note").hidden = !draft && !note;
    $("piece-note").textContent = note || "Here’s what you were working on. If you’d added photos, add them again.";
    if (draft) {
      Object.keys(TEXT).forEach((name) => { $("f-" + name).value = draft[name] || ""; });
      choose("category", draft.category);
      choose("status", draft.status);
      $("f-featured").checked = draft.featured === true;
      if (draft.position) $("f-position").value = draft.position;
    }

    $("piece-title").textContent = piece ? piece.title : "New piece";
    $("piece-delete").hidden = !piece;
    showProblem("piece-problem");
    $("f-title").removeAttribute("aria-invalid");
    showPhotos();
    openWindow($("piece"), $("piece-title"));
  }

  function showPhotos() {
    const list = editing.photos;
    $("photo-list").replaceChildren(...list.map((one, index) => {
      const item = el("li");
      const frame = photo(one.name, index ? "Photo " + (index + 1) : "Main photo");
      const remove = button("round-btn", "", () => {
        list.splice(index, 1);
        showPhotos();
        ($("photo-list").querySelector(".round-btn") || $("photo-files")).focus();
      });
      const cross = arrow();
      cross.firstChild.setAttribute("href", "#i-close");
      remove.append(cross);
      remove.setAttribute("aria-label", index ? "Remove photo " + (index + 1) : "Remove the main photo");
      frame.append(remove);
      item.append(frame, index ? button("link", "Make main photo", () => {
        list.unshift(list.splice(index, 1)[0]);
        showPhotos();
        $("photo-files").focus();
      }) : el("p", "", "Main photo"));
      return item;
    }));
    $("photo-add-words").textContent = list.length ? "Add more photos" : "Add photos";
    keepDraft();
  }

  function changed() { return !!editing && JSON.stringify(formNow()) !== editing.opened; }

  // Phones can drop a page while another app is open, so typed words are kept until they're saved.
  function keepDraft() {
    remember("sessionStorage", DRAFT_NAME, changed() ? JSON.stringify({ id: editing.id, form: formNow() }) : "");
  }

  function closePiece(force) {
    if (editing && editing.busy) return false;
    if (!force && changed() && !window.confirm("Leave without saving?")) return false;
    editing = null;
    remember("sessionStorage", DRAFT_NAME, "");
    $("piece").close();
    return true;
  }

  function busy(on, words) {
    editing.busy = on;
    $("piece-save").disabled = $("piece-delete").disabled = on;
    $("piece-save").textContent = words || "Save to website";
  }

  async function finish(changes, photos) {
    const id = editing.id;
    const asked = editing.asked;
    showProblem("piece-problem");
    busy(true, "Saving…");
    try {
      const result = await save(changes, photos, (words) => { $("piece-save").textContent = words; });
      busy(false);
      closePiece(true);
      if (asked) clearAsk();
      if (result.same) say("The website already says that.");
      const row = id ? $("rows").querySelector('[data-piece="' + CSS.escape(id) + '"]') : $("rows").querySelector("button");
      if (row) row.focus();
    } catch (error) {
      busy(false);
      showProblem("piece-problem", error);
    }
  }

  $("piece-form").addEventListener("submit", (event) => {
    event.preventDefault();
    if (editing.busy) return;
    const now = formNow();
    const set = {};
    $("f-title").removeAttribute("aria-invalid");
    try {
      Object.keys(now).forEach((name) => {
        if (editing.id && JSON.stringify(now[name]) === JSON.stringify(editing.start[name])) return;
        set[name] = TEXT[name] ? readText(name, now[name]) : now[name];
      });
    } catch (error) {
      showProblem("piece-problem", error);
      if (!$("f-title").value.trim()) { $("f-title").setAttribute("aria-invalid", "true"); $("f-title").focus(); }
      return;
    }
    if (!Object.keys(set).length) { closePiece(true); say("You didn’t change anything, so there was nothing to save."); return; }
    finish([editing.id ? { id: editing.id, set: set } : { isNew: true, set: set }], editing.photos.filter((one) => one.full));
  });

  $("piece-form").addEventListener("input", keepDraft);
  $("piece-form").addEventListener("change", keepDraft);
  $("piece-close").addEventListener("click", () => closePiece());
  $("piece-cancel").addEventListener("click", () => closePiece());
  $("piece").addEventListener("cancel", (event) => {
    if (event.target !== $("piece")) return;
    event.preventDefault();
    closePiece();
  });
  $("piece-delete").addEventListener("click", () => {
    if (window.confirm("Delete “" + $("piece-title").textContent + "” from the website? If you might bring it back, cancel and choose “Hide it for now” instead.")) {
      finish([{ id: editing.id, remove: true }], []);
    }
  });
  $("add").addEventListener("click", () => openPiece(""));

  /* ---------- Photos ---------- */

  function openImage(file) {
    return new Promise((done, fail) => {
      const image = new Image();
      const address = URL.createObjectURL(file);
      const bad = () => {
        URL.revokeObjectURL(address);
        fail(new Problem("“" + file.name + "” couldn’t be opened. Photos ending in .heic open on an iPhone, iPad or Mac. Anywhere else, use a .jpg or .png."));
      };
      image.onload = () => { if (image.naturalWidth) done({ image: image, address: address }); else bad(); };
      image.onerror = bad;
      image.src = address;
    });
  }

  let fit = null;

  // Draws part of the photo, in the photo's own pixels, to fill a canvas.
  function draw(context, source, part, width, height) {
    const w = fit.image.naturalWidth;
    const h = fit.image.naturalHeight;
    context.save();
    context.imageSmoothingQuality = "high";
    context.scale(width / part.w, height / part.h);
    context.translate(-part.x, -part.y);
    if (fit.turns === 1) { context.translate(h, 0); context.rotate(Math.PI / 2); }
    if (fit.turns === 2) { context.translate(w, h); context.rotate(Math.PI); }
    if (fit.turns === 3) { context.translate(0, w); context.rotate(-Math.PI / 2); }
    context.drawImage(source, 0, 0, w, h);
    context.restore();
  }

  function fitSize() {
    const w = fit.image.naturalWidth;
    const h = fit.image.naturalHeight;
    return fit.turns % 2 ? { w: h, h: w } : { w: w, h: h };
  }

  // The square of the photo that's in view. Zoomed all the way out, the whole photo fits.
  function fitView() {
    const size = fitSize();
    const short = Math.min(size.w, size.h);
    const long = Math.max(size.w, size.h);
    const side = long * Math.pow(short / long / 4, fit.zoom / 100);
    const hold = (middle, length) => side >= length ? length / 2 : Math.min(Math.max(middle, side / 2), length - side / 2);
    fit.x = hold(fit.x, size.w);
    fit.y = hold(fit.y, size.h);
    return { x: fit.x - side / 2, y: fit.y - side / 2, w: side, h: side };
  }

  function zoomTo(value) {
    fit.zoom = Math.min(Math.max(value, 0), 100);
    $("crop-zoom").value = fit.zoom;
  }

  function showFit() {
    const canvas = $("crop-view");
    const context = canvas.getContext("2d");
    context.clearRect(0, 0, canvas.width, canvas.height);
    draw(context, fit.preview, fitView(), canvas.width, canvas.height);
  }

  // Starts with the photo filling the square.
  function resetFit() {
    const size = fitSize();
    const ratio = Math.min(size.w, size.h) / Math.max(size.w, size.h);
    fit.x = size.w / 2;
    fit.y = size.h / 2;
    zoomTo(100 * Math.log(ratio) / Math.log(ratio / 4));
    showFit();
  }

  function toJpeg(canvas, quality) {
    return new Promise((done, fail) => {
      canvas.toBlob((blob) => {
        if (blob) done(blob);
        else fail(new Problem("That photo is too big to prepare here. Try a smaller one."));
      }, "image/jpeg", quality);
    });
  }

  function toBase64(blob) {
    return new Promise((done, fail) => {
      const reader = new FileReader();
      reader.onload = () => done(String(reader.result).split(",")[1]);
      reader.onerror = () => fail(new Problem("That photo couldn’t be prepared. Try it again."));
      reader.readAsDataURL(blob);
    });
  }

  // Redrawing the photo makes a clean copy, without the place or phone details in the original.
  async function finishFit() {
    const size = fitSize();
    const view = fitView();
    const part = { x: Math.max(0, view.x), y: Math.max(0, view.y) };
    part.w = Math.min(size.w, view.x + view.w) - part.x;
    part.h = Math.min(size.h, view.y + view.h) - part.y;
    const make = (most) => {
      const scale = Math.min(1, most / Math.max(part.w, part.h));
      const canvas = el("canvas");
      canvas.width = Math.max(1, Math.round(part.w * scale));
      canvas.height = Math.max(1, Math.round(part.h * scale));
      const context = canvas.getContext("2d");
      context.fillStyle = "#fff";
      context.fillRect(0, 0, canvas.width, canvas.height);
      draw(context, fit.image, part, canvas.width, canvas.height);
      return canvas;
    };
    const full = await toJpeg(make(1280), 0.86);
    const small = await toJpeg(make(640), 0.8);
    return { full: await toBase64(full), small: await toBase64(small), url: URL.createObjectURL(small) };
  }

  function closeCrop(result) {
    if (!fit) return;
    const done = fit.done;
    URL.revokeObjectURL(fit.address);
    fit = null;
    $("crop").close();
    done(result);
  }

  // Opens the window for one photo. Gives back the finished photo, or null if it was cancelled.
  async function fitPhoto(file, heading) {
    const opened = await openImage(file);
    const w = opened.image.naturalWidth;
    const h = opened.image.naturalHeight;
    const preview = el("canvas");
    const scale = Math.min(1, 1600 / Math.max(w, h));
    preview.width = Math.max(1, Math.round(w * scale));
    preview.height = Math.max(1, Math.round(h * scale));
    preview.getContext("2d").drawImage(opened.image, 0, 0, preview.width, preview.height);
    return new Promise((done) => {
      fit = { image: opened.image, address: opened.address, preview: preview, turns: 0, zoom: 0, x: 0, y: 0, done: done };
      $("crop-title").textContent = heading;
      $("crop-use").disabled = false;
      resetFit();
      openWindow($("crop"), $("crop-title"));
    });
  }

  $("crop-zoom").addEventListener("input", () => { fit.zoom = Number($("crop-zoom").value); showFit(); });
  $("crop-turn").addEventListener("click", () => { fit.turns = (fit.turns + 1) % 4; resetFit(); });
  $("crop-skip").addEventListener("click", () => closeCrop(null));
  $("crop").addEventListener("cancel", (event) => { event.preventDefault(); closeCrop(null); });
  $("crop-use").addEventListener("click", async () => {
    $("crop-use").disabled = true;
    try {
      closeCrop(await finishFit());
    } catch (error) {
      $("crop-use").disabled = false;
      window.alert(error instanceof Problem ? error.message : "That photo couldn’t be prepared. Try it again.");
    }
  });

  // One finger or the mouse moves the photo. Two fingers zoom.
  const fingers = new Map();
  const spread = () => {
    const both = Array.from(fingers.values());
    return both.length === 2 ? Math.hypot(both[0].x - both[1].x, both[0].y - both[1].y) : 0;
  };
  $("crop-view").addEventListener("pointerdown", (event) => {
    $("crop-view").setPointerCapture(event.pointerId);
    fingers.set(event.pointerId, { x: event.clientX, y: event.clientY });
  });
  $("crop-view").addEventListener("pointermove", (event) => {
    const last = fingers.get(event.pointerId);
    if (!last || !fit) return;
    const before = spread();
    const perPixel = fitView().w / $("crop-view").clientWidth;
    fingers.set(event.pointerId, { x: event.clientX, y: event.clientY });
    const after = spread();
    if (before && after) {
      const size = fitSize();
      const range = Math.log(4 * Math.max(size.w, size.h) / Math.min(size.w, size.h));
      zoomTo(fit.zoom + 100 * Math.log(after / before) / range);
    }
    fit.x -= (event.clientX - last.x) * perPixel / fingers.size;
    fit.y -= (event.clientY - last.y) * perPixel / fingers.size;
    showFit();
  });
  ["pointerup", "pointercancel"].forEach((name) => {
    $("crop-view").addEventListener(name, (event) => fingers.delete(event.pointerId));
  });
  $("crop-view").addEventListener("wheel", (event) => {
    event.preventDefault();
    zoomTo(fit.zoom - Math.sign(event.deltaY) * 4);
    showFit();
  }, { passive: false });
  $("crop-view").addEventListener("keydown", (event) => {
    const step = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[event.key];
    if (!step) return;
    event.preventDefault();
    const side = fitView().w;
    fit.x += step[0] * side / 25;
    fit.y += step[1] * side / 25;
    showFit();
  });

  function photoName(title, n) {
    return slug(title) + "-" + Date.now().toString(36) + (n ? "-" + n : "") + ".jpg";
  }

  $("photo-files").addEventListener("change", async () => {
    const files = Array.from($("photo-files").files);
    $("photo-files").value = "";
    showProblem("piece-problem");
    for (let n = 0; n < files.length && editing; n += 1) {
      try {
        const made = await fitPhoto(files[n], files.length > 1 ? "Fit photo " + (n + 1) + " of " + files.length : "Fit your photo");
        if (!made || !editing) continue;
        made.name = photoName($("f-title").value, n);
        fresh.set(made.name, made.url);
        editing.photos.push(made);
        showPhotos();
      } catch (error) {
        showProblem("piece-problem", error);
      }
    }
    if (editing) $("photo-files").focus();
  });

  /* ---------- About you, email and payment ---------- */

  function fold(id, problem, build) {
    const form = $(id + "-form");
    const submit = form.querySelector('[type="submit"]');
    form.addEventListener("submit", async (event) => {
      event.preventDefault();
      showProblem(problem);
      submit.disabled = true;
      submit.textContent = "Saving…";
      try {
        const wanted = build();
        const result = await save([{ site: wanted.site }], wanted.photos);
        if (result.same) say("The website already says that.");
        if (form.dataset.asked) { clearAsk(); delete form.dataset.asked; }
        $(id).open = false;
        render();
      } catch (error) {
        showProblem(problem, error);
      }
      submit.disabled = false;
      submit.textContent = "Save to website";
    });
  }

  // Headings with a few words, such as print options. They go under the art.
  let sectionCount = 0;

  function addSection(section) {
    const card = el("div", "section-card");
    const title = el("input");
    const text = el("textarea");
    sectionCount += 1;
    [[title, "Heading", section.title], [text, "Words", section.text]].forEach(([box, name, value]) => {
      const label = el("label", "", name);
      box.id = label.htmlFor = "section-" + name.toLowerCase() + "-" + sectionCount;
      box.value = value || "";
      card.append(label, box);
    });
    title.maxLength = 80;
    text.maxLength = 3000;
    text.rows = 5;
    if (section.title || $("section-list").children.length) {
      card.append(button("link danger", "Remove this", () => {
        card.remove();
        if (!$("section-list").children.length) addSection({});
        $("section-add").focus();
      }));
    }
    $("section-list").append(card);
    return card;
  }

  function fillSections() {
    $("section-list").replaceChildren();
    (shop.sections && shop.sections.length ? shop.sections : [{}]).forEach(addSection);
  }

  function sectionsNow() {
    return Array.from($("section-list").children, (card) => ({
      title: oneLine(card.querySelector("input").value), text: manyLines(card.querySelector("textarea").value)
    })).filter((one) => one.title || one.text);
  }

  $("section-add").addEventListener("click", () => addSection({}).querySelector("input").focus());

  fold("sections", "sections-problem", () => {
    const all = sectionsNow();
    if (!all.length && !(shop.sections || []).length) throw new Problem("Add a heading and a few words first.");
    all.forEach((one) => {
      if (!one.title) throw new Problem("Add a heading, such as “Print options”.");
      if (!one.text) throw new Problem("Add a few words under “" + one.title + "”.");
      if (/<[a-z!/?]/i.test(one.title + " " + one.text)) throw new Problem("The words have code in them. Use plain words.");
    });
    return { site: { sections: all }, photos: [] };
  });

  let portrait = null;

  function paragraphs(words) {
    return manyLines(words).split(/\n\s*\n/).map(oneLine).filter(Boolean);
  }

  function fillAbout() {
    portrait = null;
    $("about-text").value = (shop.artistText || []).join("\n\n");
    $("about-img").src = photoAddress(shop.artistPhoto || "shells-close-up.jpg");
  }

  $("about-file").addEventListener("change", async () => {
    const file = $("about-file").files[0];
    $("about-file").value = "";
    if (!file) return;
    showProblem("about-problem");
    try {
      const made = await fitPhoto(file, "Fit your photo");
      if (!made) return;
      made.name = photoName("artist", 0);
      portrait = made;
      $("about-img").src = made.url;
    } catch (error) {
      showProblem("about-problem", error);
    }
  });

  function checkStory(words) {
    const story = paragraphs(words);
    if (!story.length) throw new Problem("Add some words first.");
    if (/<[a-z!/?]/i.test(words)) throw new Problem("The text has code in it. Use plain words.");
    if (words.length > 6000) throw new Problem("The text is too long. Keep it under 6,000 characters.");
    return story;
  }

  fold("about", "about-problem", () => {
    const site = { artistText: checkStory($("about-text").value) };
    if (portrait) { site.artistPhoto = portrait.name; site.artistPhotoAlt = "Rose, the artist"; }
    return { site: site, photos: portrait ? [portrait] : [] };
  });

  function fillContact() {
    $("contact-email").value = shop.contactEmail || "";
    $("contact-pay").value = shop.payWith || "";
  }

  fold("contact", "contact-problem", () => {
    const email = safeEmail($("contact-email").value);
    const pay = oneLine($("contact-pay").value);
    if (!email) throw new Problem("Check the email address. Buyers need it to reach you.");
    if (!pay) throw new Problem("Say how buyers can pay, such as Venmo or Zelle.");
    return { site: { contactEmail: email, payWith: pay }, photos: [] };
  });

  /* ---------- Undo ---------- */

  async function showHistory() {
    $("history-note").textContent = "Getting the latest changes…";
    try {
      const list = await changesHere();
      const when = new Intl.DateTimeFormat("en-US", { weekday: "short", month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });
      $("history-list").replaceChildren(...list.map((one) => {
        const item = el("li");
        const words = el("div", "", one.words);
        words.append(el("span", "hint", when.format(one.date)));
        const back = button("link", one.newest ? "Undo this" : "Go back to before this", () => {
          if (one.newest || window.confirm("This also undoes every change made after it. Go back?")) undoFrom(one.sha);
        });
        back.setAttribute("aria-label", back.textContent + ": " + one.words);
        item.append(words, back);
        return item;
      }));
      $("history-note").textContent = list.length ? "The newest change is first." : "There’s nothing to undo yet.";
    } catch (error) {
      $("history-note").textContent = error instanceof Problem ? error.message : "The changes couldn’t be loaded. Refresh this page and try again.";
    }
  }

  $("history").addEventListener("toggle", () => { if ($("history").open) showHistory(); });

  /* ---------- Reading what ChatGPT asks for ---------- */

  const NAMES = new Map(Object.entries({
    title: "title", name: "title", price: "price", size: "dimensions", dimensions: "dimensions",
    description: "description", photo_description: "alt", alt: "alt"
  }));
  const OTHERS = ["piece", "id", "category", "status", "sold", "hidden", "featured", "position", "delete", "remove"];

  function readStatus(value) {
    const word = oneLine(value).toLowerCase().replace(/[_-]/g, " ");
    if (/^(for sale|available|on sale|visible|shown)$/.test(word)) return "for sale";
    if (/^sold( out)?$/.test(word)) return "sold";
    if (/^(hidden|hide|unlisted|not for sale|off)$/.test(word)) return "hidden";
    throw new Problem("“" + oneLine(value) + "” isn’t a status this page knows. It can be for sale, sold or hidden.");
  }

  function yes(value) { return value === true || /^(true|yes)$/i.test(oneLine(value)); }

  // Turns one change from ChatGPT into one this page can make. Anything unclear is refused.
  function readChange(raw, catalog) {
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) throw new Problem("Part of the answer couldn’t be read. Ask ChatGPT to send it again.");
    const called = oneLine(raw.piece || raw.id);
    const title = oneLine(raw.title || raw.name);
    const isNew = /^new\b/i.test(called);
    const piece = isNew ? null : findPiece(catalog, called || title);
    if (!isNew && !piece) throw new Problem("“" + (called || title || "One piece") + "” isn’t one of the pieces here. Ask ChatGPT to use the names in the list.");
    if (yes(raw.delete) || yes(raw.remove)) {
      if (isNew) throw new Problem("ChatGPT asked to delete a piece that doesn’t exist. Ask it to send the answer again.");
      return { id: piece.id, remove: true };
    }

    const set = {};
    Object.keys(raw).forEach((name) => {
      if (NAMES.has(name)) set[NAMES.get(name)] = readText(NAMES.get(name), raw[name]);
      else if (!OTHERS.includes(name)) throw new Problem("This page can’t change “" + oneLine(name).slice(0, 40) + "”. Ask ChatGPT to leave it out.");
    });
    if (isNew && !set.title) throw new Problem("The new piece needs a name. Ask ChatGPT to add one.");
    if ("category" in raw) {
      const kind = oneLine(raw.category);
      if (!/^(wall ?art|objects?)$/i.test(kind)) throw new Problem("A piece can be Wall art or Objects, not “" + kind + "”.");
      set.category = /^o/i.test(kind) ? "Objects" : "Wall art";
    }
    if ("status" in raw) set.status = readStatus(raw.status);
    else if (yes(raw.sold)) set.status = "sold";
    else if (yes(raw.hidden)) set.status = "hidden";
    else if (raw.sold === false || raw.hidden === false) set.status = "for sale";
    if ("featured" in raw) set.featured = yes(raw.featured);
    if ("position" in raw) {
      const place = Number(raw.position);
      if (!Number.isInteger(place) || place < 1) throw new Problem("“" + oneLine(raw.position) + "” isn’t a place on the page. Use 1 for the first piece.");
      set.position = place;
    }
    return isNew ? { isNew: true, set: set } : { id: piece.id, set: set };
  }

  function readRequest(asked, catalog) {
    const list = Array.isArray(asked) ? asked : asked.changes ? [].concat(asked.changes) : asked.piece ? [asked] : [];
    const changes = [];
    let draft = catalog;
    list.forEach((raw) => {
      const change = readChange(raw, draft);
      changes.push(change);
      draft = apply(draft, [change]);
    });
    if (oneLine(asked.artist_text)) changes.push({ site: { artistText: checkStory(asked.artist_text) } });
    if (!changes.length) throw new Problem("There aren’t any changes in that.");
    return changes;
  }

  function copy(words) {
    const box = el("textarea", "sr-only copy-box");
    const back = document.activeElement;
    box.value = words;
    box.readOnly = true;
    document.body.append(box);
    box.focus({ preventScroll: true });
    box.select();
    box.setSelectionRange(0, words.length);
    let worked = false;
    try { worked = document.execCommand("copy"); } catch (error) { /* Tried another way below. */ }
    box.remove();
    if (back && back.focus) back.focus({ preventScroll: true });
    if (!worked && navigator.clipboard) navigator.clipboard.writeText(words).catch(() => {});
  }

  const isPhone = /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent)
    || (/Mac/.test(navigator.platform) && navigator.maxTouchPoints > 1);

  function readAnswer(words) {
    const parts = Array.from(words.matchAll(/```[a-z]*\s*([\s\S]*?)```/gi), (block) => block[1]);
    const start = words.search(/[{[]/);
    const end = Math.max(words.lastIndexOf("}"), words.lastIndexOf("]"));
    if (start >= 0 && end > start) parts.push(words.slice(start, end + 1));
    for (const part of parts) {
      // Some apps curl the quotation marks or leave an extra comma.
      for (const attempt of [part, part.replace(/[“”]/g, '"').replace(/\u00a0/g, " ").replace(/,(\s*[}\]])/g, "$1")]) {
        try {
          const found = JSON.parse(attempt);
          if (found && typeof found === "object") return found;
        } catch (error) { /* Try the next one. */ }
      }
    }
    throw new Problem("This page couldn’t read that. Type the change in your own words, such as “Make the Shell Bouquet $45”.");
  }

  /* ---------- Asking in plain words ---------- */

  let waiting = null;     // The changes shown to be checked.
  let after = null;       // What to open once they're saved.
  let picks = [];         // The pieces chosen so far, for names that could mean more than one.

  function showReview(changes, skipped) {
    const found = changes && changes.length ? compare(shop, apply(shop, changes), changes) : [];
    waiting = found.length ? changes : null;
    $("review").hidden = !waiting;
    if (!waiting) { after = null; return; }
    $("review-list").replaceChildren(...found.map((one) => {
      const item = el("li");
      const words = el("div");
      words.append(el("b", "", (one.isNew ? "New piece: " : "") + one.title));
      one.lines.forEach((line) => words.append(el("span", line.brief === "deleted" ? "danger" : "", line.full)));
      if (one.image) item.append(photo(one.image));
      item.append(words);
      return item;
    }));
    const note = [
      skipped && skipped.length ? "Left out, because it wasn’t clear: " + quoted(skipped) + "." : "",
      after ? "After you save, there’s a place to fill in for the " + ({ add: "new piece", photo: "photos", sections: "print options" }[after.to] + ".") : ""
    ].filter(Boolean).join(" ");
    $("review-note").textContent = note;
    $("review-note").hidden = !note;
    $("review-title").focus({ preventScroll: true });
    $("review").scrollIntoView({ block: "nearest" });
  }

  function quoted(parts) { return parts.map((words) => "“" + words + "”").join(" and "); }

  function showWhich(choose) {
    $("which").hidden = !choose;
    if (!choose) return;
    $("which-title").textContent = choose.words ? "Which piece is “" + choose.words + "”?" : "Which piece do you mean?";
    $("which-list").replaceChildren(...choose.options.map((id) => {
      const piece = shop.pieces.find((one) => one.id === id);
      const item = el("li");
      const pick = button("", "", () => { picks.push([id]); readAsk(); });
      pick.append(photo(piece.image), el("span", "", piece.title));
      item.append(pick);
      return item;
    }));
    $("which-title").focus({ preventScroll: true });
    $("which").scrollIntoView({ block: "nearest" });
  }

  function clearAnswers() {
    showWhich(null);
    showReview(null);
    showProblem("ask-problem");
  }

  function clearAsk() {
    $("ask").value = "";
    remember("sessionStorage", ASK_NAME, "");
  }

  // Opens the part of this page that a request is about.
  function goTo(go) {
    if (go.to === "add") {
      openPiece("", {
        title: go.title, price: go.price, dimensions: go.size, description: go.description,
        category: "Wall art", status: "for sale", position: 1
      }, "Add a photo and check the rest, then save it.");
    } else if (go.to === "photo") {
      openPiece(go.piece);
    } else if (go.to === "sections") {
      $("sections").open = true;
      const cards = Array.from($("section-list").children);
      const same = cards.find((one) => one.querySelector("input").value.trim().toLowerCase() === go.title.toLowerCase());
      const card = same || cards.find((one) => !one.querySelector("input").value && !one.querySelector("textarea").value) || addSection({});
      const words = card.querySelector("textarea");
      card.querySelector("input").value = same ? card.querySelector("input").value : go.title;
      if (go.text && !words.value.includes(go.text)) words.value = [words.value.trim(), go.text].filter(Boolean).join("\n");
      $("sections-form").dataset.asked = "yes";
      words.focus({ preventScroll: true });
      $("sections").scrollIntoView();
      return;
    } else {
      const part = $(go.to === "undo" ? "history" : go.to);
      part.open = true;
      part.querySelector("summary").focus({ preventScroll: true });
      part.scrollIntoView();
      return;
    }
    editing.asked = true;
  }

  // Says what to do about words this page can't use.
  function unclear(words, skipped) {
    if (/\b(photos?|pictures?|pics?|images?)\b/i.test(words)) {
      return "To change photos, choose the piece in the list below. For something new, choose “Add a piece”.";
    }
    if (/\bjson\b/i.test(words)) {
      return "That looks like a message from ChatGPT. Type the change in your own words instead, such as “Make the Shell Bouquet $45”.";
    }
    if (/\b(writ|rewrit|reword|wording|descri|nicer|better|shorter|longer|spell|grammar|suggest|idea)/i.test(words)) {
      return "This page can’t write words for you. Choose the piece in the list below and type them in its description.";
    }
    return "This page couldn’t work out " + (skipped.length && skipped.join().length < 160 ? quoted(skipped) : "that")
      + ". Say which piece and what to change, such as “Make the Shell Bouquet $45”.";
  }

  // Works out what's in the box. It asks which piece when that isn't clear, and saves nothing itself.
  function readAsk() {
    const words = manyLines($("ask").value);
    clearAnswers();
    try {
      const found = window.readPlainWords(words, shop.pieces, picks);
      if (found.choose) { showWhich(found.choose); return; }
      const changes = found.changes.length ? readRequest({ changes: found.changes }, shop) : [];
      after = found.go;
      showReview(changes, found.skipped);
      if (waiting) return;
      if (found.go) { goTo(found.go); return; }
      throw new Problem(changes.length && !found.skipped.length
        ? "The website already says that, so there’s nothing to change." : unclear(words, found.skipped));
    } catch (error) {
      showProblem("ask-problem", error);
    }
  }

  $("ask-next").addEventListener("click", async () => {
    clearAnswers();
    if (!$("ask").value.trim()) {
      showProblem("ask-problem", new Problem("Type what you’d like to change first."));
      $("ask").focus();
      return;
    }
    $("ask-next").disabled = true;
    $("ask-next").textContent = "Checking…";
    try {
      await refresh();
      picks = [];
      // ChatGPT's answer works in this box, too.
      if (/[{[][\s\S]*["“](changes|piece|artist_text)["”]/.test($("ask").value)) takeAnswer($("ask").value);
      else readAsk();
    } catch (error) {
      showProblem("ask-problem", error);
    }
    $("ask-next").disabled = false;
    $("ask-next").textContent = "Next";
    if (document.activeElement === document.body) $("ask-next").focus({ preventScroll: true });
  });

  $("ask").addEventListener("input", () => {
    remember("sessionStorage", ASK_NAME, $("ask").value);
    // What's shown below was about the old words.
    clearAnswers();
  });
  $("ask").addEventListener("keydown", (event) => {
    if (event.key !== "Enter" || event.shiftKey || event.isComposing || isPhone) return;
    event.preventDefault();
    if (!$("ask-next").disabled) $("ask-next").click();
  });
  $("which-none").addEventListener("click", () => { picks.push([]); readAsk(); });

  function takeAnswer(words) {
    clearAnswers();
    try {
      showReview(readRequest(readAnswer(words), shop));
      if (!waiting) throw new Problem("The website already says that, so there’s nothing to change.");
    } catch (error) {
      showProblem("ask-problem", error);
    }
  }

  $("review-cancel").addEventListener("click", () => { clearAnswers(); $("ask-next").focus(); });
  $("review-save").addEventListener("click", async () => {
    if (!waiting) return;
    const next = after;
    $("review-save").disabled = $("ask-next").disabled = $("ask").readOnly = true;
    $("review-save").textContent = "Saving…";
    showProblem("ask-problem");
    try {
      const result = await save(waiting);
      if (result.same) say("The website already says that.");
      clearAnswers();
      clearAsk();
    } catch (error) {
      showProblem("ask-problem", error);
      $("ask-problem").scrollIntoView({ block: "nearest" });
    }
    $("review-save").disabled = $("ask-next").disabled = $("ask").readOnly = false;
    $("review-save").textContent = "Save to website";
    if (waiting) return;
    if (next) goTo(next);
    else $("ask-next").focus({ preventScroll: true });
  });

  /* ---------- Tools for the browser inside the ChatGPT app ---------- */

  function describeShop() {
    return {
      pieces: shop.pieces.map((piece, index) => ({
        piece: piece.id, title: piece.title, price: piece.price || "", size: piece.dimensions || "", category: piece.category,
        status: statusOf(piece), featured: (shop.featured || []).includes(piece.id), position: index + 1,
        photos: (piece.image ? 1 : 0) + (piece.photos || []).length,
        description: piece.description || "", photo_description: piece.alt || ""
      })),
      artist_text: (shop.artistText || []).join("\n\n")
    };
  }

  const words = (description) => ({ type: "string", description: description });
  const TOOLS = [
    {
      name: "get_website",
      description: "Read every piece in the Sea Sourced Arts shop, with its short name, price, size, status and description, and the text about the artist.",
      inputSchema: { type: "object", properties: {}, additionalProperties: false },
      annotations: { readOnlyHint: true },
      execute: async () => {
        await refresh();
        return describeShop();
      }
    },
    {
      name: "save_changes",
      description: "Change, add, hide or delete pieces, or replace the text about the artist. This saves to the live website, which updates in about a minute. Send only what changes. Photos can’t be added here: the person does that on the page. Any save can be undone with undo_last_change.",
      inputSchema: {
        type: "object",
        properties: {
          changes: {
            type: "array",
            items: {
              type: "object",
              properties: {
                piece: words("The piece’s short name from get_website, or new to add a piece."),
                title: words("The name shown on the website. Needed for a new piece."),
                price: words("Such as $45."),
                size: words("Such as 8 x 10 inches. Start with About if it’s an estimate."),
                description: words("One or two plain sentences."),
                photo_description: words("One sentence about the main photo for people who can’t see it."),
                category: { type: "string", enum: ["Wall art", "Objects"] },
                status: { type: "string", enum: ["for sale", "sold", "hidden"], description: "Hidden keeps the piece off the website until it’s for sale again." },
                featured: { type: "boolean", description: "Whether it appears in the big photo at the top of the website." },
                position: { type: "integer", minimum: 1, description: "Its place on the page. 1 is first." },
                delete: { type: "boolean", description: "True deletes the piece. Use status hidden if it may come back." }
              },
              required: ["piece"],
              additionalProperties: false
            }
          },
          artist_text: words("New text for Meet the Artist, with an empty line between paragraphs. It replaces all of the old text.")
        },
        additionalProperties: false
      },
      execute: async (asked) => {
        await refresh();
        const result = await save(readRequest(asked || {}, shop));
        if (result.same) return { saved: false, note: "The website already says that, so nothing changed." };
        return {
          saved: true,
          changed: result.found.map((one) => (one.isNew ? "New piece: " : "") + one.title + ": " + one.lines.map((line) => line.full).join(". ")),
          note: "It’ll be on the website in about a minute."
        };
      }
    },
    {
      name: "undo_last_change",
      description: "Undo the newest saved change to the shop. This also saves to the live website.",
      inputSchema: { type: "object", properties: {}, additionalProperties: false },
      execute: async () => {
        const list = await changesHere();
        // A save made a moment ago may not be in the list yet.
        const missing = latestSave && !list.some((one) => one.sha === latestSave);
        if (!missing && !(list.length && list[0].newest)) throw new Problem("The newest change wasn’t made on this page, so it can’t be undone here.");
        const result = await undo(missing ? latestSave : list[0].sha);
        return result.same ? { undone: false, note: "The website already says that, so nothing changed." }
          : { undone: true, note: "The website will show the version from before that change in about a minute." };
      }
    }
  ];

  async function offerTools() {
    const host = document.modelContext;
    if (!host || typeof host.registerTool !== "function") return;
    for (const tool of TOOLS) {
      const run = tool.execute;
      await host.registerTool(Object.assign({}, tool, {
        execute: async (input) => {
          try {
            return await run(input);
          } catch (error) {
            if (!(error instanceof Problem)) console.error(error);
            return { saved: false, problem: error instanceof Problem ? error.message : "Something went wrong. Refresh the page and try again." };
          }
        }
      }));
    }
    // This browser remembers the key now, so the chat doesn't need to see it in the address.
    history.replaceState(history.state, "", location.pathname);
  }

  /* ---------- Making the private link ---------- */

  function keyIn(words) {
    const found = String(words).match(/github_pat_[A-Za-z0-9_]{20,}/);
    return found ? found[0] : "";
  }

  $("setup-github").href = "https://github.com/settings/personal-access-tokens/new?" + new URLSearchParams({
    name: "Sea Sourced Arts edit page",
    description: "Lets the private edit link change the Sea Sourced Arts website. Delete this key to turn the link off.",
    target_name: REPO.split("/")[0],
    expires_in: "none",
    contents: "write"
  });

  $("setup-form").addEventListener("submit", async (event) => {
    event.preventDefault();
    const typed = $("setup-key").value.trim();
    const send = $("setup-form").querySelector("button");
    showProblem("setup-problem");
    send.disabled = true;
    send.textContent = "Checking…";
    try {
      key = keyIn(typed);
      if (!key) {
        throw new Problem(/^gh[a-z]_/.test(typed)
          ? "That key opens your whole GitHub account. Use step 1 to make one for this website only."
          : "That doesn’t look like the key. It starts with github_pat_.");
      }
      try {
        // Saving an empty file that nothing uses proves the key can save.
        await github("POST", "/git/blobs", { content: "", encoding: "utf-8" });
      } catch (error) {
        if (error.status === 401) throw new Problem("GitHub doesn’t accept that key. Copy it again, or make a new one.");
        if (error.status === 403 || error.status === 404) throw new Problem("That key can’t save to this website. Make a new one, choose “Only select repositories” and pick sea-sourced-arts.");
        throw error;
      }
      const others = await fetch("https://api.github.com/user/repos?visibility=private&per_page=1", {
        cache: "no-store", headers: { Authorization: "Bearer " + key, Accept: "application/vnd.github+json" }
      }).then((reply) => reply.ok ? reply.json() : []).catch(() => []);
      if (others.length) throw new Problem("That key also opens your private projects. Delete it on GitHub, make a new one and choose “Only select repositories”.");

      const address = PAGE + "#key=" + key;
      remember("localStorage", KEY_NAME, key);
      $("setup-key").value = "";
      $("setup-form").hidden = true;
      $("setup-link").value = address;
      $("setup-open").href = address;
      $("setup-done").hidden = false;
      $("setup-done-title").focus();
    } catch (error) {
      key = "";
      showProblem("setup-problem", error);
    }
    send.disabled = false;
    send.textContent = "Make the private link";
  });

  $("setup-link").addEventListener("focus", () => $("setup-link").select());
  $("setup-copy").addEventListener("click", () => { copy($("setup-link").value); $("setup-copied").textContent = "Copied."; });
  $("setup-open").addEventListener("click", (event) => {
    event.preventDefault();
    location.href = $("setup-open").href;
    location.reload();
  });

  /* ---------- Start ---------- */

  async function refresh() {
    const now = await latest();
    loadedAt = Date.now();
    if (shop && write(shop) === write(now.catalog)) return;
    // Someone else changed the shop, so the message about the last save is out of date.
    if (shop) { latestSave = ""; say(""); }
    shop = now.catalog;
    render();
    loadLatest();
  }

  async function start() {
    key = keyIn(location.hash);
    if (key) remember("localStorage", KEY_NAME, key);
    else key = keyIn(recall("localStorage", KEY_NAME));

    if (!key || location.hash === "#setup") {
      $("intro").textContent = "This page opens with a private link. If you had one and can’t find it, ask for it again.";
      $("setup").hidden = false;
      $("setup").open = location.hash === "#setup";
      return;
    }

    try {
      await refresh();
    } catch (error) {
      $("intro").textContent = "This page couldn’t open.";
      showProblem("problem", error);
      return;
    }

    $("intro").textContent = "Nothing changes until you choose “Save to website”. Then it’s on the website in about a minute.";
    $("editor").hidden = false;
    $("ask").value = recall("sessionStorage", ASK_NAME) || "";
    // The private link doesn't need to stay in the address bar on a computer, where others may see it.
    // Phones keep it, because they can forget what a page has saved.
    if (!isPhone && recall("localStorage", KEY_NAME) === key) history.replaceState(history.state, "", location.pathname);

    try {
      const draft = JSON.parse(recall("sessionStorage", DRAFT_NAME) || "null");
      if (draft && draft.form && (!draft.id || shop.pieces.some((piece) => piece.id === draft.id))) {
        openPiece(draft.id, draft.form);
      }
    } catch (error) { remember("sessionStorage", DRAFT_NAME, ""); }
    // Steps past the entry a window left behind if the page was refreshed while it was open.
    if (history.state && history.state.open && !$("piece").open) history.back();

    offerTools().catch((error) => console.warn("The ChatGPT tools aren’t available.", error));
  }

  // Shows changes made somewhere else, such as in the ChatGPT app, when someone comes back to this page.
  function comeBack() {
    if (document.hidden || !shop || saving || waiting || !$("which").hidden || document.querySelector("dialog[open]")) return;
    if (Date.now() - loadedAt > 20000) refresh().catch(() => {});
  }
  document.addEventListener("visibilitychange", comeBack);
  window.addEventListener("focus", comeBack);

  window.addEventListener("beforeunload", (event) => {
    const story = shop && $("about").open && ($("about-text").value !== (shop.artistText || []).join("\n\n") || portrait);
    const news = shop && $("sections").open && JSON.stringify(sectionsNow()) !== JSON.stringify(shop.sections || []);
    if (saving || changed() || story || news) { event.preventDefault(); event.returnValue = ""; }
  });

  start();
})();
