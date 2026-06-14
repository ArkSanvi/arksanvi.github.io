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

        var blobs = [
            { bx: 0.15, by: 0.2,  x: 0.15, y: 0.2,  r: 420, c: [15, 118, 110],  pull: 0.04,  phase: 0   },
            { bx: 0.78, by: 0.25, x: 0.78, y: 0.25, r: 380, c: [249, 115, 22],   pull: 0.03,  phase: 1.5 },
            { bx: 0.5,  by: 0.7,  x: 0.5,  y: 0.7,  r: 350, c: [94, 234, 212],   pull: 0.035, phase: 3   },
            { bx: 0.25, by: 0.85, x: 0.25, y: 0.85, r: 300, c: [234, 179, 8],     pull: 0.025, phase: 4.5 },
            { bx: 0.85, by: 0.72, x: 0.85, y: 0.72, r: 340, c: [20, 184, 166],    pull: 0.032, phase: 6   },
            { bx: 0.5,  by: 0.12, x: 0.5,  y: 0.12, r: 280, c: [224, 122, 95],    pull: 0.02,  phase: 7.5 },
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
            smoothMX += (mouseNX - smoothMX) * 0.035;
            smoothMY += (mouseNY - smoothMY) * 0.035;

            ctx.clearRect(0, 0, W, H);

            for (var i = 0; i < blobs.length; i++) {
                var b = blobs[i];

                // Organic sine/cosine drift
                var dx = Math.sin(time * 1.1 + b.phase) * 0.07
                       + Math.cos(time * 0.6 + b.phase * 1.4) * 0.04;
                var dy = Math.cos(time * 0.8 + b.phase) * 0.06
                       + Math.sin(time * 1.3 + b.phase * 0.7) * 0.035;

                // Cursor pull
                var px = (smoothMX - b.bx) * b.pull;
                var py = (smoothMY - b.by) * b.pull;

                // Target
                var tx = b.bx + dx + px;
                var ty = b.by + dy + py;

                // Interpolate smoothly
                b.x += (tx - b.x) * 0.025;
                b.y += (ty - b.y) * 0.025;

                // Scale radius with viewport
                var radius = b.r * Math.max(W, H) / 1440;

                // Pixel position
                var posX = b.x * W;
                var posY = b.y * H;

                // Radial gradient — more opaque for light backgrounds
                var grad = ctx.createRadialGradient(posX, posY, 0, posX, posY, radius);
                grad.addColorStop(0,   'rgba(' + b.c[0] + ',' + b.c[1] + ',' + b.c[2] + ', 0.45)');
                grad.addColorStop(0.4, 'rgba(' + b.c[0] + ',' + b.c[1] + ',' + b.c[2] + ', 0.2)');
                grad.addColorStop(1,   'rgba(' + b.c[0] + ',' + b.c[1] + ',' + b.c[2] + ', 0)');

                ctx.beginPath();
                ctx.arc(posX, posY, radius, 0, Math.PI * 2);
                ctx.fillStyle = grad;
                ctx.fill();
            }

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
        var CONNECTION_DIST = 120;
        var pMouseX = -9999, pMouseY = -9999;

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

            // Draw connection lines between nearby particles
            for (var i = 0; i < particles.length; i++) {
                for (var j = i + 1; j < particles.length; j++) {
                    var dx = particles[i].x - particles[j].x;
                    var dy = particles[i].y - particles[j].y;
                    var dist = Math.sqrt(dx * dx + dy * dy);
                    if (dist < CONNECTION_DIST) {
                        var lineOpacity = (1 - dist / CONNECTION_DIST) * 0.08;
                        pCtx.beginPath();
                        pCtx.moveTo(particles[i].x, particles[i].y);
                        pCtx.lineTo(particles[j].x, particles[j].y);
                        pCtx.strokeStyle = 'rgba(15,118,110,' + lineOpacity + ')';
                        pCtx.lineWidth = 0.5;
                        pCtx.stroke();
                    }
                }
            }

            // Draw and update particles
            for (var i = 0; i < particles.length; i++) {
                var p = particles[i];

                // Gentle sway
                p.phase += 0.008;
                var swayX = Math.sin(p.phase) * p.sway;

                // Mouse repulsion
                var mdx = p.x - pMouseX;
                var mdy = p.y - pMouseY;
                var mDist = Math.sqrt(mdx * mdx + mdy * mdy);
                if (mDist < 100 && mDist > 0) {
                    var force = (100 - mDist) / 100 * 1.5;
                    p.x += (mdx / mDist) * force;
                    p.y += (mdy / mDist) * force;
                }

                p.x += p.vx + swayX * 0.15;
                p.y += p.vy;

                // Wrap/respawn
                if (p.y < -20 || p.x < -20 || p.x > pW + 20) {
                    particles[i] = createParticle(false);
                    continue;
                }

                // Glow dot
                var grad = pCtx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.size * 3);
                grad.addColorStop(0, 'rgba(' + p.color[0] + ',' + p.color[1] + ',' + p.color[2] + ',' + p.opacity + ')');
                grad.addColorStop(0.5, 'rgba(' + p.color[0] + ',' + p.color[1] + ',' + p.color[2] + ',' + (p.opacity * 0.3) + ')');
                grad.addColorStop(1, 'rgba(' + p.color[0] + ',' + p.color[1] + ',' + p.color[2] + ',0)');

                pCtx.beginPath();
                pCtx.arc(p.x, p.y, p.size * 3, 0, Math.PI * 2);
                pCtx.fillStyle = grad;
                pCtx.fill();

                // Core dot
                pCtx.beginPath();
                pCtx.arc(p.x, p.y, p.size * 0.5, 0, Math.PI * 2);
                pCtx.fillStyle = 'rgba(' + p.color[0] + ',' + p.color[1] + ',' + p.color[2] + ',' + (p.opacity + 0.2) + ')';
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
       7. CARD SPOTLIGHT
    ───────────────────────────────────────────── */
    function addSpotlight(selector, color) {
        var cards = document.querySelectorAll(selector);
        for (var i = 0; i < cards.length; i++) {
            (function (card) {
                var shine = card.querySelector('.exp-shine, .bento-shine');
                if (!shine) return;
                card.addEventListener('mousemove', function (e) {
                    var r = card.getBoundingClientRect();
                    var x = e.clientX - r.left;
                    var y = e.clientY - r.top;
                    shine.style.background = 'radial-gradient(500px circle at ' + x + 'px ' + y + 'px, ' + color + ', transparent 60%)';
                });
            })(cards[i]);
        }
    }
    addSpotlight('.exp-card', 'rgba(15,118,110,0.07)');
    addSpotlight('.bento-card', 'rgba(15,118,110,0.06)');

});
