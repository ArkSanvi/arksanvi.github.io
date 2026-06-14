/* ═══════════════════════════════════════════════
   INTERACTIVE MESH GRADIENT + INTERACTIONS
═══════════════════════════════════════════════ */

document.addEventListener('DOMContentLoaded', function () {

    /* ─────────────────────────────────────────────
       1. MESH GRADIENT CANVAS
    ───────────────────────────────────────────── */
    var canvas = document.getElementById('meshCanvas');
    if (canvas) {
        var ctx = canvas.getContext('2d');
        var W = 0, H = 0;
        var mouseNX = 0.5, mouseNY = 0.5;
        var smoothMX = 0.5, smoothMY = 0.5;
        var time = 0;

        // Base colors stored as HSL for easy shifting
        var blobs = [
            { bx: 0.15, by: 0.2,  x: 0.15, y: 0.2,  r: 420, h: 174, s: 77, l: 25,  pull: 0.18,  phase: 0   },
            { bx: 0.78, by: 0.25, x: 0.78, y: 0.25, r: 380, h: 25,  s: 95, l: 53,  pull: 0.14,  phase: 1.5 },
            { bx: 0.5,  by: 0.7,  x: 0.5,  y: 0.7,  r: 350, h: 168, s: 78, l: 64,  pull: 0.16,  phase: 3   },
            { bx: 0.25, by: 0.85, x: 0.25, y: 0.85, r: 300, h: 45,  s: 93, l: 47,  pull: 0.10,  phase: 4.5 },
            { bx: 0.85, by: 0.72, x: 0.85, y: 0.72, r: 340, h: 172, s: 80, l: 40,  pull: 0.15,  phase: 6   },
            { bx: 0.5,  by: 0.12, x: 0.5,  y: 0.12, r: 280, h: 13,  s: 67, l: 63,  pull: 0.09,  phase: 7.5 },
        ];

        function sizeCanvas() {
            var dpr = Math.min(window.devicePixelRatio || 1, 2);
            W = window.innerWidth;
            H = window.innerHeight;
            canvas.width = W * dpr;
            canvas.height = H * dpr;
            canvas.style.width = W + 'px';
            canvas.style.height = H + 'px';
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        }

        sizeCanvas();
        window.addEventListener('resize', sizeCanvas);

        document.addEventListener('mousemove', function (e) {
            mouseNX = e.clientX / W;
            mouseNY = e.clientY / H;
        });

        function renderMesh() {
            time += 0.004;
            smoothMX += (mouseNX - smoothMX) * 0.08;
            smoothMY += (mouseNY - smoothMY) * 0.08;

            // Hue shift driven by cursor position (-30 to +30 degrees)
            var hueShift = (smoothMX - 0.5) * 60;

            ctx.clearRect(0, 0, W, H);

            // ── Draw existing blobs with cursor-driven hue shift ──
            for (var i = 0; i < blobs.length; i++) {
                var b = blobs[i];

                // Organic sine/cosine drift
                var dx = Math.sin(time * 1.1 + b.phase) * 0.07
                       + Math.cos(time * 0.6 + b.phase * 1.4) * 0.04;
                var dy = Math.cos(time * 0.8 + b.phase) * 0.06
                       + Math.sin(time * 1.3 + b.phase * 0.7) * 0.035;

                // Strong cursor pull
                var px = (smoothMX - b.bx) * b.pull;
                var py = (smoothMY - b.by) * b.pull;

                var tx = b.bx + dx + px;
                var ty = b.by + dy + py;

                // Fast smooth interpolation
                b.x += (tx - b.x) * 0.06;
                b.y += (ty - b.y) * 0.06;

                // Blobs near cursor grow larger
                var blobDist = Math.sqrt(
                    (b.x - smoothMX) * (b.x - smoothMX) +
                    (b.y - smoothMY) * (b.y - smoothMY)
                );
                var proximityBoost = blobDist < 0.4 ? (1 - blobDist / 0.4) * 0.35 : 0;

                var radius = b.r * (1 + proximityBoost) * Math.max(W, H) / 1440;
                var posX = b.x * W;
                var posY = b.y * H;

                // Shifted hue
                var shiftedH = ((b.h + hueShift) % 360 + 360) % 360;

                var grad = ctx.createRadialGradient(posX, posY, 0, posX, posY, radius);
                var baseAlpha = 0.55 + proximityBoost * 0.3;
                grad.addColorStop(0,   'hsla(' + shiftedH + ',' + b.s + '%,' + b.l + '%,' + baseAlpha + ')');
                grad.addColorStop(0.4, 'hsla(' + shiftedH + ',' + b.s + '%,' + b.l + '%,' + (baseAlpha * 0.4) + ')');
                grad.addColorStop(1,   'hsla(' + shiftedH + ',' + b.s + '%,' + b.l + '%, 0)');

                ctx.beginPath();
                ctx.arc(posX, posY, radius, 0, Math.PI * 2);
                ctx.fillStyle = grad;
                ctx.fill();
            }

            // ── Cursor-following color blob ──
            // A bright blob that follows the mouse and shifts color
            var cursorPosX = smoothMX * W;
            var cursorPosY = smoothMY * H;
            var cursorRadius = 320 * Math.max(W, H) / 1440;

            // Hue cycles based on combined X+Y position
            var cursorHue = (smoothMX * 120 + smoothMY * 80 + time * 15) % 360;

            var cGrad = ctx.createRadialGradient(cursorPosX, cursorPosY, 0, cursorPosX, cursorPosY, cursorRadius);
            cGrad.addColorStop(0,   'hsla(' + cursorHue + ', 80%, 60%, 0.4)');
            cGrad.addColorStop(0.3, 'hsla(' + cursorHue + ', 75%, 55%, 0.2)');
            cGrad.addColorStop(0.6, 'hsla(' + ((cursorHue + 40) % 360) + ', 70%, 50%, 0.08)');
            cGrad.addColorStop(1,   'hsla(' + cursorHue + ', 70%, 50%, 0)');

            ctx.beginPath();
            ctx.arc(cursorPosX, cursorPosY, cursorRadius, 0, Math.PI * 2);
            ctx.fillStyle = cGrad;
            ctx.fill();

            requestAnimationFrame(renderMesh);
        }

        renderMesh();
    }

    /* ─────────────────────────────────────────────
       1b. FLOATING PARTICLE SYSTEM
    ───────────────────────────────────────────── */
    var pCanvas = document.getElementById('particleCanvas');
    if (pCanvas) {
        var pCtx = pCanvas.getContext('2d');
        var pW = 0, pH = 0;
        var particles = [];
        var PARTICLE_COUNT = 55;
        var CONNECTION_DIST = 140;
        var pMouseX = -9999, pMouseY = -9999;
        var REPULSE_RADIUS = 200;
        var REPULSE_FORCE = 3;

        // Click ripple system
        var ripples = [];
        document.addEventListener('click', function (e) {
            ripples.push({
                x: e.clientX,
                y: e.clientY,
                radius: 0,
                maxRadius: 250,
                opacity: 0.5,
                speed: 4,
            });
        });

        var pColors = [
            [15, 118, 110],    // teal
            [249, 115, 22],    // orange
            [234, 179, 8],     // amber
            [94, 234, 212],    // light teal
            [20, 184, 166],    // medium teal
        ];

        function sizeParticleCanvas() {
            var dpr = Math.min(window.devicePixelRatio || 1, 2);
            pW = window.innerWidth;
            pH = window.innerHeight;
            pCanvas.width = pW * dpr;
            pCanvas.height = pH * dpr;
            pCanvas.style.width = pW + 'px';
            pCanvas.style.height = pH + 'px';
            pCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
        }
        sizeParticleCanvas();
        window.addEventListener('resize', sizeParticleCanvas);

        document.addEventListener('mousemove', function (e) {
            pMouseX = e.clientX;
            pMouseY = e.clientY;
        });

        function createParticle(startRandom) {
            var col = pColors[Math.floor(Math.random() * pColors.length)];
            return {
                x: Math.random() * pW,
                y: startRandom ? Math.random() * pH : pH + Math.random() * 100,
                vx: (Math.random() - 0.5) * 0.3,
                vy: -(0.15 + Math.random() * 0.35),
                size: 1 + Math.random() * 2.5,
                opacity: 0.15 + Math.random() * 0.35,
                color: col,
                phase: Math.random() * Math.PI * 2,
                sway: 0.2 + Math.random() * 0.4,
            };
        }

        for (var i = 0; i < PARTICLE_COUNT; i++) {
            particles.push(createParticle(true));
        }

        function renderParticles() {
            pCtx.clearRect(0, 0, pW, pH);

            // ── Cursor glow light ──
            if (pMouseX > 0 && pMouseY > 0) {
                var glowR = 180;
                var glow = pCtx.createRadialGradient(pMouseX, pMouseY, 0, pMouseX, pMouseY, glowR);
                glow.addColorStop(0, 'rgba(94,234,212,0.12)');
                glow.addColorStop(0.4, 'rgba(15,118,110,0.05)');
                glow.addColorStop(1, 'rgba(15,118,110,0)');
                pCtx.beginPath();
                pCtx.arc(pMouseX, pMouseY, glowR, 0, Math.PI * 2);
                pCtx.fillStyle = glow;
                pCtx.fill();
            }

            // ── Click ripples ──
            for (var r = ripples.length - 1; r >= 0; r--) {
                var rp = ripples[r];
                rp.radius += rp.speed;
                rp.opacity *= 0.97;
                if (rp.opacity < 0.01 || rp.radius > rp.maxRadius) {
                    ripples.splice(r, 1);
                    continue;
                }
                pCtx.beginPath();
                pCtx.arc(rp.x, rp.y, rp.radius, 0, Math.PI * 2);
                pCtx.strokeStyle = 'rgba(15,118,110,' + rp.opacity + ')';
                pCtx.lineWidth = 1.5;
                pCtx.stroke();
                // inner ring
                if (rp.radius > 20) {
                    pCtx.beginPath();
                    pCtx.arc(rp.x, rp.y, rp.radius * 0.6, 0, Math.PI * 2);
                    pCtx.strokeStyle = 'rgba(249,115,22,' + (rp.opacity * 0.5) + ')';
                    pCtx.lineWidth = 0.8;
                    pCtx.stroke();
                }

                // Ripple pushes particles outward
                for (var pi = 0; pi < particles.length; pi++) {
                    var pp = particles[pi];
                    var rdx = pp.x - rp.x;
                    var rdy = pp.y - rp.y;
                    var rDist = Math.sqrt(rdx * rdx + rdy * rdy);
                    if (rDist < rp.radius + 30 && rDist > rp.radius - 30 && rDist > 0) {
                        var push = rp.opacity * 2;
                        pp.x += (rdx / rDist) * push;
                        pp.y += (rdy / rDist) * push;
                    }
                }
            }

            // ── Connection lines (brighter near cursor) ──
            for (var i = 0; i < particles.length; i++) {
                for (var j = i + 1; j < particles.length; j++) {
                    var dx = particles[i].x - particles[j].x;
                    var dy = particles[i].y - particles[j].y;
                    var dist = Math.sqrt(dx * dx + dy * dy);
                    if (dist < CONNECTION_DIST) {
                        // Lines near cursor are brighter
                        var midX = (particles[i].x + particles[j].x) / 2;
                        var midY = (particles[i].y + particles[j].y) / 2;
                        var curDist = Math.sqrt((midX - pMouseX) * (midX - pMouseX) + (midY - pMouseY) * (midY - pMouseY));
                        var cursorBoost = curDist < 200 ? (1 - curDist / 200) * 0.15 : 0;
                        var lineOpacity = (1 - dist / CONNECTION_DIST) * 0.08 + cursorBoost;
                        pCtx.beginPath();
                        pCtx.moveTo(particles[i].x, particles[i].y);
                        pCtx.lineTo(particles[j].x, particles[j].y);
                        pCtx.strokeStyle = 'rgba(15,118,110,' + lineOpacity + ')';
                        pCtx.lineWidth = 0.5 + cursorBoost * 3;
                        pCtx.stroke();
                    }
                }
            }

            // ── Draw and update particles ──
            for (var i = 0; i < particles.length; i++) {
                var p = particles[i];

                // Gentle sway
                p.phase += 0.008;
                var swayX = Math.sin(p.phase) * p.sway;

                // Mouse repulsion — strong and noticeable
                var mdx = p.x - pMouseX;
                var mdy = p.y - pMouseY;
                var mDist = Math.sqrt(mdx * mdx + mdy * mdy);
                var cursorProximity = 0;
                if (mDist < REPULSE_RADIUS && mDist > 0) {
                    var force = (REPULSE_RADIUS - mDist) / REPULSE_RADIUS * REPULSE_FORCE;
                    p.x += (mdx / mDist) * force;
                    p.y += (mdy / mDist) * force;
                    cursorProximity = 1 - mDist / REPULSE_RADIUS;
                }

                p.x += p.vx + swayX * 0.15;
                p.y += p.vy;

                // Wrap/respawn
                if (p.y < -20 || p.x < -20 || p.x > pW + 20) {
                    particles[i] = createParticle(false);
                    continue;
                }

                // Particles brighten and grow near cursor
                var drawOpacity = p.opacity + cursorProximity * 0.4;
                var drawSize = p.size * (1 + cursorProximity * 1.5);

                // Glow dot
                var grad = pCtx.createRadialGradient(p.x, p.y, 0, p.x, p.y, drawSize * 3);
                grad.addColorStop(0, 'rgba(' + p.color[0] + ',' + p.color[1] + ',' + p.color[2] + ',' + drawOpacity + ')');
                grad.addColorStop(0.5, 'rgba(' + p.color[0] + ',' + p.color[1] + ',' + p.color[2] + ',' + (drawOpacity * 0.3) + ')');
                grad.addColorStop(1, 'rgba(' + p.color[0] + ',' + p.color[1] + ',' + p.color[2] + ',0)');

                pCtx.beginPath();
                pCtx.arc(p.x, p.y, drawSize * 3, 0, Math.PI * 2);
                pCtx.fillStyle = grad;
                pCtx.fill();

                // Core dot
                pCtx.beginPath();
                pCtx.arc(p.x, p.y, drawSize * 0.5, 0, Math.PI * 2);
                pCtx.fillStyle = 'rgba(' + p.color[0] + ',' + p.color[1] + ',' + p.color[2] + ',' + Math.min(drawOpacity + 0.2, 1) + ')';
                pCtx.fill();
            }

            requestAnimationFrame(renderParticles);
        }
        renderParticles();
    }

    /* ─────────────────────────────────────────────
       2. CUSTOM CURSOR
    ───────────────────────────────────────────── */
    var dot = document.getElementById('cursorDot');
    var ring = document.getElementById('cursorRing');
    var curX = 0, curY = 0, ringX = 0, ringY = 0;

    if (dot && ring && window.innerWidth > 768) {
        document.addEventListener('mousemove', function (e) {
            curX = e.clientX;
            curY = e.clientY;
            dot.style.left = curX + 'px';
            dot.style.top  = curY + 'px';
        });

        function animateRing() {
            ringX += (curX - ringX) * 0.12;
            ringY += (curY - ringY) * 0.12;
            ring.style.left = ringX + 'px';
            ring.style.top  = ringY + 'px';
            requestAnimationFrame(animateRing);
        }
        animateRing();

        var hoverEls = document.querySelectorAll('a, button, .bento-card, .exp-card, .contact-row, .magnetic');
        for (var i = 0; i < hoverEls.length; i++) {
            hoverEls[i].addEventListener('mouseenter', function () { document.body.classList.add('hovering'); });
            hoverEls[i].addEventListener('mouseleave', function () { document.body.classList.remove('hovering'); });
        }
    }

    /* ─────────────────────────────────────────────
       3. MAGNETIC BUTTONS
    ───────────────────────────────────────────── */
    var magnetics = document.querySelectorAll('.magnetic');
    for (var i = 0; i < magnetics.length; i++) {
        (function (btn) {
            btn.addEventListener('mousemove', function (e) {
                var r = btn.getBoundingClientRect();
                var x = e.clientX - r.left - r.width / 2;
                var y = e.clientY - r.top - r.height / 2;
                btn.style.transform = 'translate(' + (x * 0.22) + 'px,' + (y * 0.22) + 'px)';
            });
            btn.addEventListener('mouseleave', function () {
                btn.style.transition = 'transform 0.45s cubic-bezier(0.16,1,0.3,1)';
                btn.style.transform = 'translate(0,0)';
            });
            btn.addEventListener('mouseenter', function () {
                btn.style.transition = 'transform 0.12s ease-out';
            });
        })(magnetics[i]);
    }

    /* ─────────────────────────────────────────────
       4. SCROLL REVEAL
    ───────────────────────────────────────────── */
    var reveals = document.querySelectorAll('.reveal');
    var revealObserver = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
            if (entry.isIntersecting) {
                var siblings = entry.target.parentElement.querySelectorAll(':scope > .reveal');
                var idx = Array.prototype.indexOf.call(siblings, entry.target);
                entry.target.style.transitionDelay = (idx * 0.07) + 's';
                entry.target.classList.add('visible');
            }
        });
    }, { threshold: 0.08, rootMargin: '0px 0px -30px 0px' });
    for (var i = 0; i < reveals.length; i++) { revealObserver.observe(reveals[i]); }

    /* ─────────────────────────────────────────────
       5. NAVBAR STATE
    ───────────────────────────────────────────── */
    var nav = document.getElementById('nav');
    window.addEventListener('scroll', function () {
        if (window.scrollY > 60) { nav.classList.add('scrolled'); }
        else { nav.classList.remove('scrolled'); }
    }, { passive: true });

    /* ─────────────────────────────────────────────
       6. SMOOTH ANCHORS
    ───────────────────────────────────────────── */
    var anchors = document.querySelectorAll('a[href^="#"]');
    for (var i = 0; i < anchors.length; i++) {
        anchors[i].addEventListener('click', function (e) {
            var href = this.getAttribute('href');
            if (href === '#') return;
            var target = document.querySelector(href);
            if (target) {
                e.preventDefault();
                var top = target.getBoundingClientRect().top + window.pageYOffset - 100;
                window.scrollTo({ top: top, behavior: 'smooth' });
            }
        });
    }

    /* ─────────────────────────────────────────────
       7. CARD SPOTLIGHT + 3D TILT
    ───────────────────────────────────────────── */
    function addTiltAndSpotlight(selector, color) {
        var cards = document.querySelectorAll(selector);
        for (var i = 0; i < cards.length; i++) {
            (function (card) {
                var shine = card.querySelector('.exp-shine, .bento-shine');

                card.addEventListener('mousemove', function (e) {
                    var r = card.getBoundingClientRect();
                    var x = e.clientX - r.left;
                    var y = e.clientY - r.top;
                    var cx = r.width / 2;
                    var cy = r.height / 2;

                    // 3D tilt
                    var rotateX = ((y - cy) / cy) * -8;
                    var rotateY = ((x - cx) / cx) * 8;
                    card.style.transform = 'perspective(800px) rotateX(' + rotateX + 'deg) rotateY(' + rotateY + 'deg) scale3d(1.02,1.02,1.02)';

                    // Spotlight
                    if (shine) {
                        shine.style.background = 'radial-gradient(500px circle at ' + x + 'px ' + y + 'px, ' + color + ', transparent 60%)';
                    }
                });

                card.addEventListener('mouseleave', function () {
                    card.style.transition = 'transform 0.5s cubic-bezier(0.16,1,0.3,1)';
                    card.style.transform = 'perspective(800px) rotateX(0) rotateY(0) scale3d(1,1,1)';
                });
                card.addEventListener('mouseenter', function () {
                    card.style.transition = 'transform 0.1s ease-out';
                });
            })(cards[i]);
        }
    }
    addTiltAndSpotlight('.exp-card', 'rgba(15,118,110,0.07)');
    addTiltAndSpotlight('.bento-card', 'rgba(15,118,110,0.06)');

    /* ─────────────────────────────────────────────
       8. DECORATIVE SHAPES PARALLAX
    ───────────────────────────────────────────── */
    var decos = document.querySelectorAll('.deco');
    if (decos.length && window.innerWidth > 768) {
        var decoDepths = [];
        for (var i = 0; i < decos.length; i++) {
            decoDepths.push(0.02 + Math.random() * 0.04);
        }
        document.addEventListener('mousemove', function (e) {
            var cx = (e.clientX / window.innerWidth - 0.5) * 2;
            var cy = (e.clientY / window.innerHeight - 0.5) * 2;
            for (var i = 0; i < decos.length; i++) {
                var depth = decoDepths[i];
                var tx = cx * depth * window.innerWidth;
                var ty = cy * depth * window.innerHeight;
                decos[i].style.transform = 'translate(' + tx + 'px, ' + ty + 'px)';
            }
        });
    }


    /* ─────────────────────────────────────────────
       10. ANIMATED STAT COUNTERS
    ───────────────────────────────────────────── */
    var statNums = document.querySelectorAll('.stat-num[data-count]');
    var statsAnimated = false;

    function animateCounters() {
        if (statsAnimated) return;
        statsAnimated = true;

        statNums.forEach(function (el) {
            var target = parseFloat(el.getAttribute('data-count'));
            var decimals = parseInt(el.getAttribute('data-decimals') || '0');
            var suffix = el.getAttribute('data-suffix') || '';
            var duration = target > 100 ? 2000 : 1200;
            var start = performance.now();

            function update(now) {
                var elapsed = now - start;
                var progress = Math.min(elapsed / duration, 1);
                // Ease out cubic
                var eased = 1 - Math.pow(1 - progress, 3);
                var current = eased * target;

                if (decimals > 0) {
                    el.textContent = current.toFixed(decimals) + suffix;
                } else {
                    el.textContent = Math.floor(current) + suffix;
                }

                if (progress < 1) {
                    requestAnimationFrame(update);
                } else {
                    if (decimals > 0) {
                        el.textContent = target.toFixed(decimals) + suffix;
                    } else {
                        el.textContent = Math.floor(target) + suffix;
                    }
                }
            }
            requestAnimationFrame(update);
        });
    }

    if (statNums.length) {
        var statsObserver = new IntersectionObserver(function (entries) {
            if (entries[0].isIntersecting) {
                animateCounters();
                statsObserver.disconnect();
            }
        }, { threshold: 0.5 });
        statsObserver.observe(document.querySelector('.hero-stats'));
    }

    /* ─────────────────────────────────────────────
       11. SCROLL PROGRESS BAR
    ───────────────────────────────────────────── */
    var progressBar = document.getElementById('scrollProgress');
    if (progressBar) {
        window.addEventListener('scroll', function () {
            var scrollTop = window.scrollY;
            var docHeight = document.documentElement.scrollHeight - window.innerHeight;
            var scrollPercent = (scrollTop / docHeight) * 100;
            progressBar.style.width = scrollPercent + '%';
        }, { passive: true });
    }

    /* ─────────────────────────────────────────────
       12. TIME-BASED GREETING
    ───────────────────────────────────────────── */
    var greetingEl = document.getElementById('greeting');
    if (greetingEl) {
        var hour = new Date().getHours();
        var timeGreet = 'Good evening';
        if (hour >= 5 && hour < 12) timeGreet = 'Good morning';
        else if (hour >= 12 && hour < 17) timeGreet = 'Good afternoon';
        greetingEl.textContent = timeGreet + ' — Open to opportunities';
    }

});

