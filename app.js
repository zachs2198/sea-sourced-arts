/* Sea Sourced Arts. To change the art, edit catalog.js instead of this file. */
function openShop() {
  "use strict";

  var SAVED_KEY = "sea-sourced-arts:saved";
  var $ = function (id) { return document.getElementById(id); };
  var calm = window.matchMedia("(prefers-reduced-motion: reduce)");

  /* ---------- Catalog ---------- */

  function text(value) {
    return typeof value === "string" || typeof value === "number" ? String(value).trim() : "";
  }

  // Photos may only come from the local assets folder.
  function localImage(value) {
    var name = text(value).replace(/^assets\//i, "");
    return /^[^\\/:?#%<>"|*]+\.(jpe?g|png|webp|avif|gif)$/i.test(name) ? "assets/" + encodeURIComponent(name) : "";
  }

  // Each photo has a small copy in assets/thumbs, so the page loads quickly.
  function small(path) {
    return path.replace("assets/", "assets/thumbs/");
  }

  // Returns a clean link, or "" for anything that isn't a plain public https address.
  function safeCheckout(value) {
    var raw = typeof value === "string" ? value.trim() : "";
    if (!/^https:\/\/[^/]/i.test(raw) || /[\s\\<>"'\u0000-\u001f\u007f-\u009f]/.test(raw)) return "";
    try {
      var url = new URL(raw);
      var publicHost = /^([a-z0-9-]+\.)+[a-z][a-z0-9-]*[a-z0-9]$/i.test(url.hostname);
      if (url.protocol !== "https:" || url.username || url.password || url.port || !publicHost) return "";
      return url.href;
    } catch (error) {
      return "";
    }
  }

  // Returns the address, or "" for anything that isn't one plain email address.
  function safeEmail(value) {
    var raw = text(value);
    return /^[a-z0-9][a-z0-9._+-]*@([a-z0-9-]+\.)+[a-z]{2,}$/i.test(raw) ? raw : "";
  }

  var catalog = window.SEA_SOURCED_ARTS || {};
  var contact = safeEmail(catalog.contactEmail);
  var payWith = text(catalog.payWith);
  var pieces = [];
  var byId = new Map();

  (Array.isArray(catalog.pieces) ? catalog.pieces : []).forEach(function (entry) {
    if (!entry || typeof entry !== "object" || entry.hidden === true) return;
    var id = text(entry.id);
    var title = text(entry.title);
    if (!id || !title || byId.has(id)) {
      console.warn("Catalog: skipped a piece with a missing title, a missing id or a repeated id.", entry);
      return;
    }
    var focus = text(entry.photoFocus);
    var photos = [entry.image].concat(Array.isArray(entry.photos) ? entry.photos : [])
      .map(localImage)
      .filter(function (path, index, list) { return path && list.indexOf(path) === index; });
    var piece = {
      id: id,
      title: title,
      photos: photos,
      image: photos[0] || "",
      wide: localImage(entry.heroImage),
      alt: text(entry.alt) || title,
      focus: /^\d{1,3}% \d{1,3}%$/.test(focus) ? focus : "50% 50%",
      category: text(entry.category),
      description: text(entry.description).replace(/([a-z][.!?])(?=[A-Z][a-z])/g, "$1 "),
      dimensions: text(entry.dimensions),
      price: text(entry.price),
      // Anything other than a clear "false" keeps the piece off sale.
      sample: entry.sample !== false,
      sold: entry.sold === true,
      open: entry.sample === false && entry.sold === false,
      checkout: safeCheckout(entry.checkoutUrl)
    };
    if (!piece.checkout && text(entry.checkoutUrl)) {
      console.warn("Catalog: the checkout link for \"" + title + "\" was skipped. Links must start with https://.");
    }
    pieces.push(piece);
    byId.set(id, piece);
  });

  // A link used twice would sell the wrong piece, so neither piece uses it.
  var links = {};
  pieces.forEach(function (piece) {
    if (piece.checkout) links[piece.checkout] = (links[piece.checkout] || 0) + 1;
  });
  pieces.forEach(function (piece) {
    if (links[piece.checkout] > 1) {
      console.warn("Catalog: \"" + piece.title + "\" shares its checkout link with another piece, so the link was skipped.");
      piece.checkout = "";
    }
  });
  if (!contact) console.warn("Catalog: contactEmail is missing or isn't an email address, so nobody can buy by email.");

  var hasSamples = pieces.some(function (piece) { return piece.sample; });
  var allSamples = pieces.every(function (piece) { return piece.sample; });

  function label(piece) {
    var parts = [piece.category];
    if (piece.sample) {
      if (!allSamples) parts.push("Preview");
    } else if (piece.sold) {
      parts.push("Sold");
    } else if (piece.price) {
      parts.push(piece.price);
    }
    return parts.filter(Boolean).join(" · ");
  }

  /* ---------- Small helpers ---------- */

  function el(tag, className, content) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    if (content) node.textContent = content;
    return node;
  }

  function button(className, content) {
    var node = el("button", className, content);
    node.type = "button";
    return node;
  }

  function icon(name) {
    var ns = "http://www.w3.org/2000/svg";
    var svg = document.createElementNS(ns, "svg");
    var use = document.createElementNS(ns, "use");
    svg.setAttribute("class", "icon");
    svg.setAttribute("aria-hidden", "true");
    use.setAttribute("href", "#i-" + name);
    svg.appendChild(use);
    return svg;
  }

  // Shows a photo, or a quiet placeholder if the file is missing.
  function setPhoto(img, path, focus) {
    var frame = img.closest(".photo");
    frame.classList.toggle("missing", !path);
    img.onload = function () { frame.classList.remove("missing"); };
    img.onerror = function () { frame.classList.add("missing"); };
    img.style.objectPosition = focus || "";
    if (path) img.src = path;
    else img.removeAttribute("src");
  }

  // Uses the small copy, or the full photo when there isn't one.
  function photo(path, focus) {
    var frame = el("div", "photo");
    var img = el("img");
    img.alt = "";
    img.loading = "lazy";
    frame.appendChild(img);
    setPhoto(img, small(path), focus);
    img.onerror = function () { setPhoto(img, path, focus); };
    return frame;
  }

  function announce(message) { $("status").textContent = message; }

  /* ---------- Saved pieces ---------- */

  var storageWorks = true;

  function readSaved() {
    try {
      var list = JSON.parse(localStorage.getItem(SAVED_KEY) || "[]");
      return new Set(Array.isArray(list) ? list.filter(function (id) { return typeof id === "string"; }) : []);
    } catch (error) {
      return new Set();
    }
  }

  var saved = readSaved();

  function setSaved(piece, on) {
    if (on) saved.add(piece.id);
    else saved.delete(piece.id);
    try {
      localStorage.setItem(SAVED_KEY, JSON.stringify(Array.from(saved)));
      storageWorks = true;
    } catch (error) {
      storageWorks = false;
    }
    renderSaved();
    announce(piece.title + (on ? " saved." : " removed from saved pieces."));
  }

  function renderSaved() {
    var list = pieces.filter(function (piece) { return saved.has(piece.id); });

    $("saved-count").hidden = !list.length;
    $("saved-count").textContent = list.length;
    $("saved-open").classList.toggle("has-saved", list.length > 0);
    $("saved-open").setAttribute("aria-label", "Saved pieces, " + (list.length || "none yet"));

    document.querySelectorAll("[data-save]").forEach(function (heart) {
      heart.setAttribute("aria-pressed", String(saved.has(heart.dataset.save)));
    });
    if (current) {
      var isSaved = saved.has(current.id);
      $("detail-save").setAttribute("aria-pressed", String(isSaved));
      $("detail-save").lastElementChild.textContent = isSaved ? "Saved" : "Save this piece";
    }

    $("saved-empty").hidden = list.length > 0;
    $("storage-note").hidden = storageWorks;
    $("saved-list").replaceChildren.apply($("saved-list"), list.map(function (piece, index) {
      var row = el("li");
      var words = el("div");
      var heading = el("h3");
      var open = button("stretch", piece.title);
      var remove = button("remove", "Remove");
      open.setAttribute("aria-haspopup", "dialog");
      open.addEventListener("click", function () {
        $("saved").close();
        openDetail(piece, $("saved-open"));
      });
      remove.setAttribute("aria-label", "Remove " + piece.title);
      remove.addEventListener("click", function () {
        setSaved(piece, false);
        var left = $("saved-list").querySelectorAll(".remove");
        (left[Math.min(index, left.length - 1)] || $("saved-browse")).focus();
      });
      heading.appendChild(open);
      words.append(heading, el("p", "", label(piece)));
      row.append(photo(piece.image, piece.focus), words, remove);
      return row;
    }));
  }

  // Keep other open tabs in step.
  window.addEventListener("storage", function (event) {
    if (event.key === SAVED_KEY || event.key === null) {
      saved = readSaved();
      renderSaved();
    }
  });

  /* ---------- Dialogs ---------- */

  function openDialog(dialog, opener, heading) {
    var bar = window.innerWidth - document.documentElement.clientWidth;
    dialog.opener = opener;
    dialog.showModal();
    document.body.classList.add("locked");
    document.body.style.paddingRight = bar ? bar + "px" : "";
    dialog.scrollTop = 0;
    heading.focus({ preventScroll: true });
  }

  [$("detail"), $("saved")].forEach(function (dialog) {
    dialog.addEventListener("click", function (event) {
      if (event.target === dialog || event.target.closest("[data-close]")) dialog.close();
    });
    dialog.addEventListener("close", function () {
      if (document.querySelector("dialog[open]")) return;
      document.body.classList.remove("locked");
      document.body.style.paddingRight = "";
      if (dialog.opener && dialog.opener.isConnected) dialog.opener.focus({ preventScroll: true });
    });
  });

  $("saved-open").addEventListener("click", function () {
    closeMenu();
    openDialog($("saved"), $("saved-open"), $("saved-title"));
  });

  $("saved-browse").addEventListener("click", function () {
    $("saved").addEventListener("close", function () { $("collection").scrollIntoView(); }, { once: true });
    $("saved").close();
  });

  /* ---------- Piece details and buying ---------- */

  var current = null;

  // Opens an email to Rose with the piece already filled in.
  function buyEmail(piece) {
    var price = piece.price ? " (" + piece.price + ")" : "";
    return "mailto:" + contact +
      "?subject=" + encodeURIComponent("Sea Sourced Arts: " + piece.title) +
      "&body=" + encodeURIComponent("Hi Rose,\r\n\r\nI'd like to buy " + piece.title + price + ". Is it still available?\r\n\r\nThank you!");
  }

  function checkoutContent(piece) {
    if (piece.sample) {
      return [
        el("p", "state", "Not for sale"),
        el("p", "note", "This is illustrative preview art, shown to give a feel for the collection.")
      ];
    }
    if (piece.sold) {
      return [el("p", "state", "Sold"), el("p", "note", "This piece has found a home.")];
    }
    var content = piece.price ? [el("p", "price", piece.price)] : [];
    if (!piece.open || !(piece.checkout || contact)) {
      return content.concat(el("p", "state", "Not available to buy yet"), el("p", "note", "Please check back soon."));
    }
    if (!piece.checkout) {
      var write = el("a", "pill pill-lg", "Email Rose to buy");
      var backup = el("p", "note", "If the button doesn’t work, email ");
      write.href = buyEmail(piece);
      write.setAttribute("aria-label", "Email Rose to buy " + piece.title);
      write.prepend(icon("mail"));
      backup.append(el("span", "address", contact), ".");
      return content.concat(
        write,
        payWith ? el("p", "note", "Rose will write back with how to pay by " + payWith + ".") : [],
        backup
      );
    }
    var buy = el("a", "pill pill-lg", "Buy this piece");
    buy.href = piece.checkout;
    buy.target = "_blank";
    buy.rel = "noopener noreferrer";
    buy.referrerPolicy = "no-referrer";
    buy.setAttribute("aria-label", "Buy this piece, " + piece.title + " (opens in a new tab)");
    buy.appendChild(icon("out"));
    return content.concat(buy, el("p", "note", "Opens " + new URL(piece.checkout).hostname + " in a new tab."));
  }

  var view = 0;

  function showPhoto(index) {
    var count = current.photos.length;
    var img = $("detail-img");
    view = count ? (index + count) % count : 0;
    var path = current.photos[view] || "";
    // The small copy fills the frame until the full photo arrives.
    img.parentNode.style.backgroundImage = path ? 'url("' + small(path) + '")' : "";
    img.removeAttribute("src");
    img.alt = view ? current.title + ", photo " + (view + 1) + " of " + count : current.alt;
    setPhoto(img, path);
    Array.from($("detail-thumbs").children).forEach(function (choice, position) {
      choice.setAttribute("aria-pressed", String(position === view));
    });
  }

  // Swipe between photos on a touch screen.
  var touch = null;
  $("detail-img").addEventListener("touchstart", function (event) {
    touch = event.touches.length === 1 ? event.touches[0] : null;
  }, { passive: true });
  $("detail-img").addEventListener("touchend", function (event) {
    if (!touch) return;
    var across = event.changedTouches[0].clientX - touch.clientX;
    var down = event.changedTouches[0].clientY - touch.clientY;
    touch = null;
    if (Math.abs(across) > 40 && Math.abs(across) > 2 * Math.abs(down)) showPhoto(view + (across < 0 ? 1 : -1));
  });

  function openDetail(piece, opener) {
    current = piece;
    $("detail-thumbs").hidden = piece.photos.length < 2;
    $("detail-thumbs").replaceChildren.apply($("detail-thumbs"), piece.photos.map(function (path, index) {
      var choice = button("thumb");
      choice.setAttribute("aria-label", "Photo " + (index + 1) + " of " + piece.photos.length);
      choice.appendChild(photo(path));
      choice.addEventListener("click", function () { showPhoto(index); });
      return choice;
    }));
    showPhoto(0);
    $("detail-title").textContent = piece.title;
    $("detail-category").textContent = piece.category;
    $("detail-description").textContent = piece.description;
    $("detail-facts").replaceChildren();
    if (piece.dimensions) {
      var row = el("div");
      row.append(el("dt", "", "Size"), el("dd", "", piece.dimensions));
      $("detail-facts").appendChild(row);
    }
    $("detail-facts").hidden = !piece.dimensions;
    $("checkout-body").replaceChildren.apply($("checkout-body"), checkoutContent(piece));
    renderSaved();
    openDialog($("detail"), opener, $("detail-title"));
  }

  $("detail-save").addEventListener("click", function () {
    setSaved(current, !saved.has(current.id));
  });

  /* ---------- Collection ---------- */

  function renderGrid() {
    $("grid").replaceChildren.apply($("grid"), pieces.map(function (piece) {
      var card = el("li", "card");
      var row = el("div", "card-row");
      var words = el("div");
      var heading = el("h3");
      var open = button("stretch", piece.title);
      var heart = button("icon-btn");
      card.dataset.category = piece.category.toLowerCase();
      open.setAttribute("aria-haspopup", "dialog");
      open.addEventListener("click", function () { openDetail(piece, open); });
      heart.dataset.save = piece.id;
      heart.setAttribute("aria-label", "Save " + piece.title);
      heart.appendChild(icon("heart"));
      heart.addEventListener("click", function () { setSaved(piece, !saved.has(piece.id)); });
      heading.appendChild(open);
      words.append(heading, el("p", "", label(piece)));
      row.append(words, heart);
      card.append(photo(piece.image, piece.focus), row);
      return card;
    }));
  }

  function applyFilter(filter) {
    var shown = 0;
    document.querySelectorAll("#grid .card").forEach(function (card) {
      card.hidden = filter !== "all" && card.dataset.category !== filter;
      if (!card.hidden) shown += 1;
    });
    document.querySelectorAll("#filters button").forEach(function (choice) {
      choice.setAttribute("aria-pressed", String(choice.dataset.filter === filter));
    });
    $("grid-empty").hidden = shown > 0;
    $("grid-empty").textContent = pieces.length
      ? "There’s nothing in this group yet."
      : "The collection isn’t showing right now. Please check back soon.";
    return shown;
  }

  $("filters").addEventListener("click", function (event) {
    var choice = event.target.closest("[data-filter]");
    if (!choice) return;
    var shown = applyFilter(choice.dataset.filter);
    announce(shown === 1 ? "Showing 1 piece." : "Showing " + shown + " pieces.");
  });

  /* ---------- Featured photo ---------- */

  var featured = (Array.isArray(catalog.featured) ? catalog.featured : [])
    .map(function (id) { return byId.get(id); })
    .filter(function (piece, index, list) { return piece && list.indexOf(piece) === index; });
  if (!featured.length) featured = pieces.slice(0, 3);
  var slide = 0;

  function showSlide(index, moving) {
    slide = (index + featured.length) % featured.length;
    var piece = featured[slide];
    $("hero-img").alt = piece.alt;
    setPhoto($("hero-img"), piece.wide || piece.image, piece.wide ? "" : piece.focus);
    $("hero-open").textContent = piece.title;
    if (moving && !calm.matches) $("hero-img").animate([{ opacity: 0.25 }, { opacity: 1 }], { duration: 350, easing: "ease-out" });
  }

  $("hero-prev").addEventListener("click", function () { showSlide(slide - 1, true); });
  $("hero-next").addEventListener("click", function () { showSlide(slide + 1, true); });
  $("hero-open").addEventListener("click", function () {
    if (featured.length) openDetail(featured[slide], $("hero-open"));
  });

  /* ---------- Phone menu ---------- */

  function setMenu(open) {
    $("site-nav").classList.toggle("open", open);
    $("menu-btn").setAttribute("aria-expanded", String(open));
    $("menu-icon").setAttribute("href", open ? "#i-close" : "#i-menu");
  }
  function closeMenu() { setMenu(false); }

  $("menu-btn").addEventListener("click", function () {
    setMenu($("menu-btn").getAttribute("aria-expanded") !== "true");
  });
  $("site-nav").addEventListener("click", function (event) {
    if (event.target.closest("a")) closeMenu();
  });
  document.addEventListener("click", function (event) {
    if (!event.target.closest(".site-header")) closeMenu();
  });
  document.addEventListener("keydown", function (event) {
    if (event.key === "Escape" && $("site-nav").classList.contains("open")) {
      closeMenu();
      $("menu-btn").focus();
    }
  });

  /* ---------- Start ---------- */

  renderGrid();
  applyFilter("all");
  renderSaved();

  if (featured.length) {
    showSlide(0, false);
    $("hero-controls").hidden = featured.length < 2;
    var loadPhotos = function () {
      featured.forEach(function (piece) { if (piece.image) new Image().src = piece.wide || piece.image; });
    };
    if (document.readyState === "complete") loadPhotos();
    else window.addEventListener("load", loadPhotos);
  } else {
    $("hero").hidden = true;
  }

  if (hasSamples) {
    $("preview-note").textContent = allSamples
      ? "The pieces shown here are illustrative preview art and aren’t for sale."
      : "Pieces marked Preview are illustrative and aren’t for sale.";
    $("preview-note").hidden = false;
  }

  if (contact) {
    $("faq-email").href = "mailto:" + contact;
    $("faq-email").textContent = contact;
    $("faq-write").hidden = false;
  }

  if (payWith) $("faq-pay").textContent = payWith;

  // Print options and other news go under the art.
  (Array.isArray(catalog.sections) ? catalog.sections : []).forEach(function (entry, index) {
    var title = text(entry && entry.title);
    var words = text(entry && entry.text);
    if (!title || !words) return;
    var section = el("section", "wrap news");
    var heading = el("h2", "", title);
    var body = el("div");
    heading.id = "news-" + index;
    section.setAttribute("aria-labelledby", heading.id);
    body.append(el("p", "", words));
    if (contact) {
      var link = el("a", "text-link", "Email Rose ");
      link.href = "mailto:" + contact + "?subject=" + encodeURIComponent(title);
      link.append(icon("mail"));
      body.append(link);
    }
    section.append(heading, body);
    $("artist").before(section);
  });

  // The page has its own artist text and photo, used until the catalog has some.
  var story = (Array.isArray(catalog.artistText) ? catalog.artistText : []).map(text).filter(Boolean);
  if (story.length) {
    document.querySelectorAll(".artist-copy p").forEach(function (old) { old.remove(); });
    $("artist-title").after.apply($("artist-title"), story.map(function (words) { return el("p", "", words); }));
  }
  $("artist-note").hidden = catalog.artistPhotoIsSample === false;
  $("artist-img").onerror = function () { $("artist-img").closest(".photo").classList.add("missing"); };
  if (localImage(catalog.artistPhoto)) {
    $("artist-img").src = localImage(catalog.artistPhoto);
    $("artist-img").alt = text(catalog.artistPhotoAlt) || "The artist";
  }
}

// Runs the newest catalog.js, which index.html has asked for. When the site is opened from a folder
// or that didn't work, it uses the ordinary copy.
Promise.resolve(window.NEWEST_CATALOG).then(function (words) {
  "use strict";
  var script = document.createElement("script");
  if (words) script.text = words;
  else {
    script.src = "catalog.js";
    script.onload = script.onerror = openShop;
  }
  document.head.append(script);
  if (words) openShop();
});
