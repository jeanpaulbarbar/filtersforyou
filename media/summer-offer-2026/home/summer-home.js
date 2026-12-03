(function(){
  if (!window.ffySummer) return;
  var SYS = 'Pure Home Reserve';
  var drawer = document.getElementById('drawer');

  window.smrClaim = function(qf, sys){
    if (!qf || !drawer || !drawer.contains(qf) || !qf._show) return;
    var form = qf.querySelector('form');
    var nm = form.querySelector('input[name="name"]'), tel = form.querySelector('input[name="phone"]');
    var sub = form.querySelector('input[name="suburb"]'), mail = form.querySelector('input[name="email"]');
    var p2 = qf.querySelector('[data-step="2"]');
    var t = drawer.querySelector('.dhead b'), q2 = p2.querySelector('.qt'), h2 = p2.querySelector('.hint');
    var done = qf.querySelector('.done'), db = done.querySelector('b'), dp = done.querySelector('p');
    if (!nm || !tel || !sub || !mail || !t || !q2 || !h2) return;
    if (!qf._smr) qf._smr = {home: sub.parentNode, t: t.textContent, al: drawer.getAttribute('aria-label') || '', q2: q2.textContent, h2: h2.textContent,
      db: db.textContent, dp: dp.innerHTML, mph: mail.placeholder, sph: sub.placeholder, sac: sub.getAttribute('autocomplete') || ''};
    var o = qf._smr, was = qf.classList.contains('smr-claim'), fin = qf.classList.contains('finished');
    if (sys === SYS){
      qf.classList.add('smr-claim'); drawer.classList.add('smr-claim');
      var chip = qf.querySelector('.hx-pick b');
      qf.classList.toggle('smr-solo', !chip || chip.textContent.replace(/\s+/g, ' ').trim() === 'Your setup: ' + SYS);
      t.textContent = 'Claim your summer offer'; drawer.setAttribute('aria-label', 'Claim your summer offer');
      q2.textContent = 'Where do we call you?';
      h2.textContent = 'A person calls you, usually the same day.';
      tel.parentNode.insertBefore(sub, tel.nextSibling);
      sub.setAttribute('autocomplete', 'address-level2'); sub.placeholder = 'Your suburb or postcode';
      nm.setAttribute('enterkeyhint', 'next'); tel.setAttribute('enterkeyhint', 'next'); sub.setAttribute('enterkeyhint', 'next'); mail.setAttribute('enterkeyhint', 'send');
      nm.setAttribute('autocapitalize', 'words'); sub.setAttribute('autocapitalize', 'words');
      mail.setAttribute('data-optional', ''); mail.required = false; mail.placeholder = 'Email (optional)';
      mail.dispatchEvent(new Event('input'));
      db.textContent = "You're in. We're onto it.";
      dp.textContent = "A person will call you to book your install. Your free air purifier and cartridges come with it. Message before 4pm on a weekday and it's the same day.";
      if (!fin){
        qf._show(2);
        if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
      }
    } else if (was){
      o.home.appendChild(sub);
      sub.setAttribute('autocomplete', o.sac); sub.placeholder = o.sph;
      mail.removeAttribute('data-optional'); mail.required = true; mail.placeholder = o.mph;
      mail.dispatchEvent(new Event('input'));
      t.textContent = o.t; drawer.setAttribute('aria-label', o.al); q2.textContent = o.q2; h2.textContent = o.h2; db.textContent = o.db; dp.innerHTML = o.dp;
      qf.classList.remove('smr-claim', 'smr-solo'); drawer.classList.remove('smr-claim');
      if (!fin) qf._show(0);
    }
  };

  if (drawer) drawer.addEventListener('click', function(e){
    var b = e.target && e.target.closest ? e.target.closest('.smr-opt') : null;
    if (!b) return;
    var g = b.closest('[data-smr-pick]');
    [].forEach.call(g.querySelectorAll('.smr-opt'), function(x){ x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
    g.classList.remove('smr-miss');
    var er = g.querySelector('.smr-err'); if (er) er.hidden = true;
  });

  function field(f, name, value){
    var i = document.createElement('input');
    i.type = 'hidden'; i.name = name; i.value = value; i.setAttribute('data-smr-f', '');
    f.appendChild(i);
  }

  document.addEventListener('submit', function(e){
    var f = e.target, qf = f && f.closest ? f.closest('[data-qform]') : null;
    if (!qf) return;
    [].forEach.call(f.querySelectorAll('input[data-smr-f]'), function(i){ i.parentNode.removeChild(i); });
    var msg = f.querySelector('input[name="message"],textarea[name="message"]');
    if (msg && msg._smrLine){
      if (msg.value.indexOf(msg._smrLine) === 0) msg.value = msg.value.slice(msg._smrLine.length).replace(/^\s+/, '');
      msg._smrLine = '';
    }
    if (!qf.classList.contains('smr-claim')) return;
    var vals = {}, miss = null;
    [].forEach.call(qf.querySelectorAll('[data-smr-pick]'), function(g){
      var on = g.querySelector('.smr-opt[aria-pressed="true"]'), v = on ? on.getAttribute('data-v') : '';
      var er = g.querySelector('.smr-err');
      vals[g.getAttribute('data-smr-pick')] = v;
      g.classList.toggle('smr-miss', !v);
      if (er) er.hidden = !!v;
      if (!v && !miss) miss = g;
    });
    if (miss){
      e.preventDefault(); e.stopImmediatePropagation();
      if (miss.scrollIntoView) miss.scrollIntoView({block: 'center', behavior: 'smooth'});
      return;
    }
    var line = 'Summer offer claim. Pure Home Reserve, free air purifier, free cartridges. Pay: ' + vals.payment + '. Home: ' + vals.home + '.';
    field(f, 'offer', 'Summer offer');
    field(f, 'payment', vals.payment);
    field(f, 'home', vals.home);
    if (msg){
      var base = msg.value.replace(/^\s+|\s+$/g, '');
      msg._smrLine = line;
      msg.value = base ? line + ' ' + base : line;
    } else field(f, 'message', line);
  }, true);

  var hero = document.querySelector('.hero.smr-on');
  if (hero && 'IntersectionObserver' in window){
    new IntersectionObserver(function(es){
      hero.classList.toggle('smr-idle', !es[es.length - 1].isIntersecting);
    }).observe(hero);
  }

  window.smrCk = true;
  var ck = document.querySelector('.ffy-ck'), lock = hero ? hero.querySelector('.smr-lock') : null, sun = hero ? hero.querySelector('.smr-lock__sun') : null;
  if (hero){
    var setCk = function(px){ hero.style.setProperty('--smr-ck', px + 'px'); };
    if (ck && lock && sun){
      var live = true;
      var fit = function(){
        setCk(0);
        var top = parseFloat(getComputedStyle(sun).top) || 0;
        for (var e = lock; e; e = e.offsetParent) top += e.offsetTop;
        setCk(Math.max(0, Math.round(ck.offsetHeight + 8 - top)));
      };
      fit();
      if ('ResizeObserver' in window){
        new ResizeObserver(function(){ if (live && document.body.contains(ck) && window.pageYOffset < 40) fit(); }).observe(ck);
      }
      var ckBtn = ck.querySelector('button');
      if (ckBtn) ckBtn.addEventListener('click', function(){
        live = false;
        hero.classList.add('smr-ckgo');
        setCk(0);
        document.documentElement.classList.remove('smr-ck');
      });
    } else {
      setCk(0);
      document.documentElement.classList.remove('smr-ck');
    }
  }
})();
